<?php

namespace App\Http\Controllers\Api;

use App\Actions\CorrigirCategoria;
use App\Actions\DetectarTransferencias;
use App\Domain\Competencia;
use App\Domain\NormalizadorDescricao;
use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Transaction;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TransacaoController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $mes = Competencia::deString($request->query('mes'));
        if ($mes === null) {
            throw new ApiException('MES_INVALIDO', 'Mês inválido. Use YYYY-MM.', 422);
        }

        $query = $request->user()->transactions()->with('category:id,nome,slug');

        $query->doMes($mes);

        if ($request->filled('tipo')) {
            $tipo = (string) $request->query('tipo');
            if (! in_array($tipo, [Transaction::TIPO_ENTRADA, Transaction::TIPO_SAIDA], true)) {
                throw new ApiException('VALIDACAO', 'Tipo inválido.', 422);
            }
            $query->where('tipo', $tipo);
        }

        if ($request->filled('categoria_id')) {
            $query->where('category_id', (int) $request->query('categoria_id'));
        }

        if ($request->filled('conta_id')) {
            $query->where('account_id', (int) $request->query('conta_id'));
        }

        if ($request->has('ignorada')) {
            $query->where('ignorada', filter_var($request->query('ignorada'), FILTER_VALIDATE_BOOLEAN));
        }

        if ($request->filled('busca')) {
            $busca = NormalizadorDescricao::normalizar((string) $request->query('busca'));
            $escapado = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $busca);
            $query->where('descricao_normalizada', 'like', "%{$escapado}%");
        }

        $paginado = $query->orderByDesc('data')->orderByDesc('id')->paginate(20);

        return response()->json([
            'data' => collect($paginado->items())->map(fn (Transaction $t) => $this->item($t))->all(),
            'meta' => [
                'page' => $paginado->currentPage(),
                'per_page' => $paginado->perPage(),
                'total' => $paginado->total(),
            ],
        ]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $transacao = $request->user()->transactions()->with('category:id,nome,slug')->findOrFail($id);

        return response()->json($this->item($transacao));
    }

    public function corrigirCategoria(Request $request, int $id, CorrigirCategoria $corrigir): JsonResponse
    {
        $dados = $request->validate([
            'categoria_id' => ['required', 'integer'],
            'criar_regra' => ['sometimes', 'boolean'],
            'aplicar_retroativamente' => ['sometimes', 'boolean'],
            'palavra_chave' => ['sometimes', 'nullable', 'string', 'min:3', 'max:120'],
        ]);

        $transacao = $request->user()->transactions()->findOrFail($id);
        $categoria = Category::find((int) $dados['categoria_id']);

        if ($categoria === null) {
            throw new ApiException('CATEGORIA_INVALIDA', 'Categoria não encontrada.', 422);
        }

        $regra = $corrigir->executar(
            transacao: $transacao,
            categoria: $categoria,
            criarRegra: (bool) ($dados['criar_regra'] ?? false),
            aplicarRetroativo: (bool) ($dados['aplicar_retroativo'] ?? true),
            palavraChave: $dados['palavra_chave'] ?? null,
        );

        $corpo = $this->item($transacao->refresh()->load('category:id,nome,slug'));
        $corpo['regra_criada'] = $regra === null ? null : [
            'id' => $regra->id,
            'palavra_chave' => $regra->palavra_chave,
            'categoria_id' => $regra->category_id,
        ];

        return response()->json($corpo);
    }

    public function ignorar(Request $request, int $id, DetectarTransferencias $detectar): JsonResponse
    {
        $dados = $request->validate([
            'ignorada' => ['required', 'boolean'],
        ]);

        $transacao = $request->user()->transactions()->findOrFail($id);

        if ($dados['ignorada'] === false) {
            if ($transacao->par_transferencia_id !== null) {
                // Desfazer o par mantém o total simétrico (RN2).
                $detectar->desfazerPar($transacao);
            } else {
                // Ignorada manualmente: limpar as flags direto (não há par).
                $transacao->forceFill(['ignorada' => false, 'ignorada_motivo' => null])->save();
            }
        } else {
            $transacao->forceFill([
                'ignorada' => true,
                'ignorada_motivo' => $transacao->par_transferencia_id !== null
                    ? Transaction::MOTIVO_TRANSFERENCIA
                    : Transaction::MOTIVO_MANUAL,
            ])->save();
        }

        return response()->json($this->item($transacao->refresh()->load('category:id,nome,slug')));
    }

    /** @return array<string,mixed> */
    private function item(Transaction $t): array
    {
        return [
            'id' => $t->id,
            'data' => $t->data->format('Y-m-d'),
            'descricao' => $t->descricao,
            'valor_centavos' => $t->valor_centavos,
            'tipo' => $t->tipo,
            'categoria' => $t->category === null ? null : [
                'id' => $t->category->id,
                'nome' => $t->category->nome,
                'slug' => $t->category->slug,
            ],
            'categoria_origem' => $t->categoria_origem,
            'conta_id' => $t->account_id,
            'ignorada' => $t->ignorada,
            'ignorada_motivo' => $t->ignorada_motivo,
            'par_transferencia_id' => $t->par_transferencia_id,
        ];
    }
}
