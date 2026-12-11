<?php

namespace App\Http\Controllers\Api;

use App\Contracts\Bank\BankProvider;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;

class BancoController extends Controller
{
    public function index(BankProvider $provider): JsonResponse
    {
        $bancos = array_map(fn ($b) => [
            'codigo' => $b->codigo,
            'nome' => $b->nome,
            'logo_url' => $b->logoUrl,
        ], $provider->listarBancos());

        return response()->json(['data' => $bancos]);
    }
}
