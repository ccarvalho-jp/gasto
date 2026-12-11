<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\JsonResponse;

class CategoriaController extends Controller
{
    public function index(): JsonResponse
    {
        $categorias = Category::query()
            ->orderBy('ordem')
            ->orderBy('nome')
            ->get()
            ->map(fn (Category $c) => [
                'id' => $c->id,
                'nome' => $c->nome,
                'slug' => $c->slug,
                'icone' => $c->icone,
                'cor' => $c->cor,
                'is_sistema' => $c->is_sistema,
                'ordem' => $c->ordem,
            ]);

        return response()->json(['data' => $categorias]);
    }
}
