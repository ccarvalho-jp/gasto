<?php

namespace App\Http\Controllers\Api;

use App\Actions\RelatorioMensal;
use App\Domain\Competencia;
use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function index(Request $request, RelatorioMensal $relatorio): JsonResponse
    {
        $mes = Competencia::deString($request->query('mes'));
        if ($mes === null) {
            throw new ApiException('MES_INVALIDO', 'Mês inválido. Use YYYY-MM.', 422);
        }

        return response()->json($relatorio->dashboard($request->user(), $mes));
    }
}
