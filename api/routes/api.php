<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BancoController;
use App\Http\Controllers\Api\CategoriaController;
use App\Http\Controllers\Api\ConexaoController;
use App\Http\Controllers\Api\ContaController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\HealthController;
use App\Http\Controllers\Api\OrcamentoController;
use App\Http\Controllers\Api\RegraController;
use App\Http\Controllers\Api\TransacaoController;
use Illuminate\Support\Facades\Route;

Route::get('/health', [HealthController::class, 'index']);

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::put('/me/renda', [AuthController::class, 'atualizarRenda']);

    Route::get('/bancos', [BancoController::class, 'index']);

    Route::get('/conexoes', [ConexaoController::class, 'index']);
    Route::post('/conexoes', [ConexaoController::class, 'store']);
    Route::delete('/conexoes/{id}', [ConexaoController::class, 'destroy']);
    Route::post('/conexoes/{id}/sincronizar', [ConexaoController::class, 'sincronizar']);

    Route::get('/contas', [ContaController::class, 'index']);

    Route::get('/transacoes', [TransacaoController::class, 'index']);
    Route::get('/transacoes/{id}', [TransacaoController::class, 'show']);
    Route::patch('/transacoes/{id}/categoria', [TransacaoController::class, 'corrigirCategoria']);
    Route::patch('/transacoes/{id}/ignorar', [TransacaoController::class, 'ignorar']);

    Route::get('/categorias', [CategoriaController::class, 'index']);

    Route::get('/regras', [RegraController::class, 'index']);
    Route::post('/regras', [RegraController::class, 'store']);
    Route::patch('/regras/{id}', [RegraController::class, 'update']);
    Route::delete('/regras/{id}', [RegraController::class, 'destroy']);

    Route::get('/orcamentos', [OrcamentoController::class, 'index']);
    Route::put('/orcamentos/{mes}/geral', [OrcamentoController::class, 'definirGeral']);
    Route::put('/orcamentos/{mes}/categorias/{categoriaId}', [OrcamentoController::class, 'definirCategoria']);
    Route::delete('/orcamentos/{mes}/categorias/{categoriaId}', [OrcamentoController::class, 'removerCategoria']);

    Route::get('/dashboard', [DashboardController::class, 'index']);
});
