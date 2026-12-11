<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Account;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ContaController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $contas = Account::query()
            ->whereHas('connection', fn ($q) => $q->where('user_id', $request->user()->id))
            ->with('connection:id,banco_nome')
            ->orderBy('id')
            ->get()
            ->map(fn (Account $a) => [
                'id' => $a->id,
                'nome' => $a->nome ?? 'Conta',
                'tipo' => $a->tipo,
                'banco' => $a->connection?->banco_nome,
                'saldo_centavos' => $a->saldo_centavos,
                'moeda' => 'BRL',
            ]);

        return response()->json(['data' => $contas]);
    }
}
