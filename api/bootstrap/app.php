<?php

use App\Exceptions\ApiException;
use App\Exceptions\ConsentimentoInvalidoException;
use App\Exceptions\PalavraChaveObrigatoriaException;
use App\Exceptions\ProviderIndisponivelException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->api(prepend: [
            EnsureFrontendRequestsAreStateful::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Envelope de erro único: {error:{code,message,details}}.
        $envelope = function (string $code, string $message, int $status, array $details = []) {
            return response()->json([
                'error' => ['code' => $code, 'message' => $message, 'details' => (object) $details],
            ], $status);
        };

        $exceptions->render(function (ApiException $e, Request $request) use ($envelope) {
            return $envelope($e->codigo, $e->getMessage(), $e->status, $e->detalhes);
        });

        $exceptions->render(function (ValidationException $e, Request $request) use ($envelope) {
            return $envelope('VALIDACAO', 'Dados inválidos.', 422, $e->errors());
        });

        $exceptions->render(function (AuthenticationException $e, Request $request) use ($envelope) {
            return $envelope('NAO_AUTENTICADO', 'Autenticação necessária.', 401);
        });

        $exceptions->render(function (ModelNotFoundException|NotFoundHttpException $e, Request $request) use ($envelope) {
            return $envelope('NAO_ENCONTRADO', 'Recurso não encontrado.', 404);
        });

        $exceptions->render(function (PalavraChaveObrigatoriaException $e, Request $request) use ($envelope) {
            return $envelope('PALAVRA_CHAVE_OBRIGATORIA', 'Não foi possível criar a regra: informe uma palavra-chave.', 422);
        });

        $exceptions->render(function (ConsentimentoInvalidoException $e, Request $request) use ($envelope) {
            return $envelope('CONSENTIMENTO_INVALIDO', 'A conexão com o banco expirou. Reconecte para continuar.', 409);
        });

        $exceptions->render(function (ProviderIndisponivelException $e, Request $request) use ($envelope) {
            return $envelope('PROVIDER_INDISPONIVEL', 'O banco está indisponível no momento. Tente de novo.', 503);
        });
    })->create();
