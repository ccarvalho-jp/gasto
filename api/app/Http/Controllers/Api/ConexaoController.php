<?php

namespace App\Http\Controllers\Api;

use App\Actions\ImportarTransacoes;
use App\Contracts\Bank\BankProvider;
use App\Domain\Competencia;
use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Models\Connection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

class ConexaoController extends Controller
{
    public function __construct(private readonly BankProvider $provider) {}

    public function index(Request $request): JsonResponse
    {
        $conexoes = $request->user()->connections()
            ->orderByDesc('id')
            ->get()
            ->map(fn (Connection $c) => $this->item($c));

        return response()->json(['data' => $conexoes]);
    }

    public function store(Request $request): JsonResponse
    {
        $dados = $request->validate([
            'banco_codigo' => ['required', 'string'],
        ]);

        $banco = collect($this->provider->listarBancos())->firstWhere('codigo', $dados['banco_codigo']);

        if ($banco === null) {
            throw new ApiException('BANCO_INVALIDO', 'Banco não encontrado.', 422);
        }

        // Consentimento SIMULADO: cria já ativa, sem redirecionamento externo.
        $conexao = Connection::create([
            'user_id' => $request->user()->id,
            'provider' => config('services.bank_provider', 'mock'),
            'banco_codigo' => $banco->codigo,
            'banco_nome' => $banco->nome,
            'conexao_ref' => $banco->codigo.'#'.Str::lower((string) Str::ulid()),
            'status' => Connection::STATUS_ATIVA,
            'consentimento_em' => Carbon::now(),
            'expira_em' => Carbon::now()->addYear(),
        ]);

        return response()->json(
            $this->item($conexao) + ['consentimento_simulado' => true],
            201,
        );
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $conexao = $request->user()->connections()->findOrFail($id);

        // Revogação soft: histórico permanece, sync futuro bloqueado (RF-B5).
        $conexao->forceFill([
            'status' => Connection::STATUS_REVOGADA,
            'revogada_em' => Carbon::now(),
        ])->save();

        return response()->json($this->item($conexao));
    }

    public function sincronizar(Request $request, int $id, ImportarTransacoes $importar): JsonResponse
    {
        $conexao = $request->user()->connections()->findOrFail($id);

        if ($conexao->revogada()) {
            throw new ApiException('CONEXAO_REVOGADA', 'Esta conexão foi desconectada. Reconecte o banco para sincronizar.', 409);
        }

        $desde = null;
        if ($request->filled('desde')) {
            $competencia = Competencia::deString((string) $request->input('desde'));
            if ($competencia === null) {
                throw new ApiException('MES_INVALIDO', 'Data inicial inválida. Use YYYY-MM-DD.', 422);
            }
            $desde = $competencia->toDateTimeImmutable();
        }

        $resumo = $importar->executar($conexao, $desde);

        return response()->json($resumo->paraArray());
    }

    /** @return array<string,mixed> */
    private function item(Connection $c): array
    {
        return [
            'id' => $c->id,
            'banco_codigo' => $c->banco_codigo,
            'banco_nome' => $c->banco_nome,
            'banco' => $c->banco_nome,
            'status' => $c->status,
            'consentimento_em' => $c->consentimento_em?->toIso8601String(),
            'expira_em' => $c->expira_em?->toIso8601String(),
            'revogada_em' => $c->revogada_em?->toIso8601String(),
            'ultima_sincronizacao_em' => $c->ultima_sincronizacao_em?->toIso8601String(),
            'erro_mensagem' => $c->erro_mensagem,
        ];
    }
}
