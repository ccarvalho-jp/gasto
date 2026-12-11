<?php

namespace App\Http\Controllers\Api;

use App\Domain\NormalizadorDescricao;
use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\CategoryRule;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RegraController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $regras = $request->user()->rules()
            ->with('category:id,nome')
            ->orderByDesc('id')
            ->get()
            ->map(fn (CategoryRule $r) => $this->item($r));

        return response()->json(['data' => $regras]);
    }

    public function store(Request $request): JsonResponse
    {
        $dados = $request->validate([
            'palavra_chave' => ['required', 'string', 'min:3', 'max:120'],
            'categoria_id' => ['required', 'integer'],
            'prioridade' => ['sometimes', 'integer', 'min:0', 'max:1000'],
        ]);

        $categoria = Category::find((int) $dados['categoria_id']);
        if ($categoria === null) {
            throw new ApiException('CATEGORIA_INVALIDA', 'Categoria não encontrada.', 422);
        }

        try {
            $regra = CategoryRule::create([
                'user_id' => $request->user()->id,
                'escopo' => CategoryRule::ESCOPO_USUARIO,
                'palavra_chave' => $dados['palavra_chave'],
                'palavra_chave_normalizada' => NormalizadorDescricao::normalizar($dados['palavra_chave']),
                'category_id' => $categoria->id,
                'prioridade' => $dados['prioridade'] ?? 50,
                'ativa' => true,
            ]);
        } catch (QueryException $e) {
            if (($e->errorInfo[1] ?? null) === 1062) {
                throw new ApiException('REGRA_DUPLICADA', 'Já existe uma regra com essa palavra-chave.', 409);
            }
            throw $e;
        }

        return response()->json($this->item($regra->load('category:id,nome')), 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $regra = $request->user()->rules()->findOrFail($id);

        $dados = $request->validate([
            'palavra_chave' => ['sometimes', 'string', 'min:3', 'max:120'],
            'categoria_id' => ['sometimes', 'integer'],
            'prioridade' => ['sometimes', 'integer', 'min:0', 'max:1000'],
            'ativa' => ['sometimes', 'boolean'],
        ]);

        if (isset($dados['categoria_id'])) {
            $categoria = Category::find((int) $dados['categoria_id']);
            if ($categoria === null) {
                throw new ApiException('CATEGORIA_INVALIDA', 'Categoria não encontrada.', 422);
            }
            $regra->category_id = $categoria->id;
        }

        if (isset($dados['palavra_chave'])) {
            $regra->palavra_chave = $dados['palavra_chave'];
            $regra->palavra_chave_normalizada = NormalizadorDescricao::normalizar($dados['palavra_chave']);
        }

        if (isset($dados['prioridade'])) {
            $regra->prioridade = $dados['prioridade'];
        }

        if (array_key_exists('ativa', $dados)) {
            $regra->ativa = (bool) $dados['ativa'];
        }

        $regra->save();

        return response()->json($this->item($regra->load('category:id,nome')));
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $regra = $request->user()->rules()->findOrFail($id);
        $regra->delete();

        return response()->json(null, 204);
    }

    /** @return array<string,mixed> */
    private function item(CategoryRule $r): array
    {
        return [
            'id' => $r->id,
            'palavra_chave' => $r->palavra_chave,
            'categoria_id' => $r->category_id,
            'categoria' => $r->category === null ? null : [
                'id' => $r->category->id,
                'nome' => $r->category->nome,
            ],
            'escopo' => $r->escopo,
            'prioridade' => $r->prioridade,
            'ativa' => $r->ativa,
        ];
    }
}
