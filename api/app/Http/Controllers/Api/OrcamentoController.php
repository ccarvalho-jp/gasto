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
use Illuminate\Support\Carbon;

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

    public function definirGeral(Request $request, string $mes): JsonResponse
    {
        $competencia = $this->mesOuFalha($mes);
        $limite = $this->limite($request);

        $orcamento = Budget::query()
            ->where('user_id', $request->user()->id)
            ->where('mes', $competencia->format('Y-m-01'))
            ->whereNull('category_id')
            ->first();

        if ($orcamento === null) {
            $orcamento = new Budget([
                'user_id' => $request->user()->id,
                'category_id' => null,
                'mes' => $competencia->format('Y-m-01'),
            ]);
        }

        $orcamento->limite_centavos = $limite;
        $orcamento->save();

        return response()->json($this->item($orcamento, null));
    }

    public function definirCategoria(Request $request, string $mes, int $categoriaId): JsonResponse
    {
        $competencia = $this->mesOuFalha($mes);
        $limite = $this->limite($request);

        $categoria = Category::find($categoriaId);
        if ($categoria === null) {
            throw new ApiException('CATEGORIA_INVALIDA', 'Categoria não encontrada.', 422);
        }

        $orcamento = Budget::updateOrCreate(
            [
                'user_id' => $request->user()->id,
                'mes' => $competencia->format('Y-m-01'),
                'category_id' => $categoria->id,
            ],
            ['limite_centavos' => $limite],
        );

        return response()->json($this->item($orcamento, $categoria->nome));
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

    /** @return array<string,mixed> */
    private function item(Budget $b, ?string $categoriaNome): array
    {
        return [
            'escopo' => $b->category_id === null ? 'geral' : 'categoria',
            'categoria_id' => $b->category_id,
            'categoria_nome' => $categoriaNome,
            'mes' => Carbon::parse($b->mes)->format('Y-m-01'),
            'limite_centavos' => $b->limite_centavos,
        ];
    }
}
