<?php

namespace App\Http\Controllers\Api;

use App\Actions\RelatorioMensal;
use App\Domain\Competencia;
use App\Exceptions\ApiException;
use App\Http\Concerns\ValidaCentavos;
use App\Http\Controllers\Controller;
use App\Models\Budget;
use App\Models\Category;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrcamentoController extends Controller
{
    use ValidaCentavos;

    public function index(Request $request, RelatorioMensal $relatorio): JsonResponse
    {
        $mes = $this->mesOuFalha($request->query('mes'));

        return response()->json([
            'mes' => Competencia::chave($mes),
            'data' => $relatorio->orcamentos((int) $request->user()->id, $mes)->values()->all(),
        ]);
    }

    public function definirGeral(Request $request, string $mes, RelatorioMensal $relatorio): JsonResponse
    {
        $competencia = $this->mesOuFalha($mes);
        $limite = $this->limite($request);

        // Geral usa category_id NULL: whereNull evita o clássico `= NULL` do SQL.
        $orcamento = Budget::query()
            ->where('user_id', $request->user()->id)
            ->where('mes', $competencia->format('Y-m-01'))
            ->whereNull('category_id')
            ->first() ?? new Budget([
                'user_id' => $request->user()->id,
                'category_id' => null,
                'mes' => $competencia->format('Y-m-01'),
            ]);

        $orcamento->limite_centavos = $limite;
        $orcamento->save();

        return response()->json($this->item($relatorio, (int) $request->user()->id, $competencia, null));
    }

    public function definirCategoria(Request $request, string $mes, int $categoriaId, RelatorioMensal $relatorio): JsonResponse
    {
        $competencia = $this->mesOuFalha($mes);
        $limite = $this->limite($request);

        $categoria = Category::find($categoriaId);
        if ($categoria === null) {
            throw new ApiException('CATEGORIA_INVALIDA', 'Categoria não encontrada.', 422);
        }

        Budget::updateOrCreate(
            [
                'user_id' => $request->user()->id,
                'mes' => $competencia->format('Y-m-01'),
                'category_id' => $categoria->id,
            ],
            ['limite_centavos' => $limite],
        );

        return response()->json($this->item($relatorio, (int) $request->user()->id, $competencia, $categoria->id));
    }

    public function removerCategoria(Request $request, string $mes, int $categoriaId): JsonResponse
    {
        $competencia = $this->mesOuFalha($mes);

        Budget::query()
            ->where('user_id', $request->user()->id)
            ->where('mes', $competencia->format('Y-m-01'))
            ->where('category_id', $categoriaId)
            ->delete();

        return response()->json(null, 204);
    }

    private function mesOuFalha(?string $mes): CarbonImmutable
    {
        $competencia = Competencia::deString($mes);
        if ($competencia === null) {
            throw new ApiException('MES_INVALIDO', 'Mês inválido. Use YYYY-MM.', 422);
        }

        return $competencia;
    }

    private function limite(Request $request): int
    {
        if (! $request->has('limite_centavos')) {
            throw new ApiException('VALIDACAO', 'Informe limite_centavos.', 422);
        }

        $limite = $this->centavos($request, 'limite_centavos');

        if ($limite === null) {
            throw new ApiException('LIMITE_INVALIDO', 'Limite inválido.', 422);
        }

        return $limite;
    }

    /** Item de orçamento já com progresso e alerta derivados (RN5/RN6). */
    private function item(RelatorioMensal $relatorio, int $userId, CarbonImmutable $mes, ?int $categoriaId): array
    {
        return $relatorio->orcamentos($userId, $mes)
            ->firstWhere('categoria_id', $categoriaId)
            ?? [
                'escopo' => $categoriaId === null ? 'geral' : 'categoria',
                'categoria_id' => $categoriaId,
                'limite_centavos' => 0,
                'gasto_centavos' => 0,
                'percentual' => 0,
                'alerta' => 'ok',
            ];
    }
}
