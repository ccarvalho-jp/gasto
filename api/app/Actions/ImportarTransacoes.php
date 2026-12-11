<?php

namespace App\Actions;

use App\Contracts\Bank\BankProvider;
use App\Contracts\Bank\DTO\ConexaoRef;
use App\Domain\Categorizador;
use App\Domain\NormalizadorDescricao;
use App\Domain\ResumoImportacao;
use App\Exceptions\ConsentimentoInvalidoException;
use App\Exceptions\ProviderIndisponivelException;
use App\Models\Account;
use App\Models\Category;
use App\Models\CategoryRule;
use App\Models\Connection;
use App\Models\Transaction;
use Illuminate\Database\QueryException;
use Illuminate\Support\Carbon;

/**
 * Importa contas e transações de uma conexão (RN1) e orquestra as RN2/RN3.
 *
 * Falha de infraestrutura do provedor aborta a importação marcando a conexão
 * com erro (sem gravar lote parcial); falha de dado isolado é contabilizada em
 * `erros` sem abortar as demais.
 */
final class ImportarTransacoes
{
    public function __construct(
        private readonly BankProvider $provider,
        private readonly DetectarTransferencias $detectar,
    ) {}

    public function executar(Connection $connection, ?\DateTimeImmutable $desde = null): ResumoImportacao
    {
        $resumo = new ResumoImportacao;
        $ref = new ConexaoRef($connection->provider, (string) $connection->conexao_ref, (int) $connection->user_id);
        $desde ??= $this->janelaPadrao();

        try {
            $contas = $this->provider->listarContas($ref);
            $transacoes = $this->provider->listarTransacoes($ref, $desde);
        } catch (ConsentimentoInvalidoException $e) {
            $connection->forceFill([
                'status' => Connection::STATUS_ERRO,
                'erro_codigo' => 'CONSENTIMENTO_INVALIDO',
                'erro_mensagem' => 'A conexão com o banco expirou. Reconecte para continuar.',
            ])->save();

            throw $e;
        } catch (\Throwable $e) {
            $connection->forceFill([
                'status' => Connection::STATUS_ERRO,
                'erro_codigo' => 'PROVIDER_INDISPONIVEL',
                'erro_mensagem' => 'O banco está indisponível no momento. Tente de novo.',
            ])->save();

            throw new ProviderIndisponivelException('Provedor indisponível.', previous: $e);
        }

        // 1) Contas (upsert idempotente por id_externo namespaced).
        $porExterno = [];
        foreach ($contas as $conta) {
            if ($conta->moeda !== 'BRL') {
                // Conta ignorada não entra em `erros`: `recebidas` só conta
                // transações, e o resumo precisa fechar (AC1.6).
                continue;
            }

            $account = Account::updateOrCreate(
                ['id_externo' => $this->namespace($connection, $conta->idExterno)],
                [
                    'connection_id' => $connection->id,
                    'tipo' => $conta->tipo === 'poupanca' ? 'poupanca' : 'corrente',
                    'nome' => $conta->nome,
                    'saldo_centavos' => $conta->saldoCentavos ?? 0,
                    'saldo_atualizado_em' => Carbon::now(),
                ],
            );

            $porExterno[$conta->idExterno] = $account;
        }

        // 2) Transações novas (RN1).
        $regras = CategoryRule::query()
            ->where('ativa', true)
            ->where(fn ($q) => $q->whereNull('user_id')->orWhere('user_id', $connection->user_id))
            ->get();

        $receitasId = Category::where('slug', 'receitas')->value('id');
        $outrosId = Category::where('slug', 'outros')->value('id');

        $novas = [];

        foreach ($transacoes as $dto) {
            $resumo->recebidas++;

            if ($dto->moeda !== 'BRL') {
                $resumo->erros++;

                continue;
            }

            $account = $porExterno[$dto->contaIdExterno] ?? null;
            if ($account === null || $dto->valorCentavos <= 0 || ! in_array($dto->tipo, ['entrada', 'saida'], true)) {
                $resumo->erros++; // dado inválido isolado

                continue;
            }

            $idExterno = $this->namespace($connection, $dto->idExterno);

            try {
                if (Transaction::where('id_externo', $idExterno)->exists()) {
                    $resumo->duplicadas++;

                    continue;
                }

                $novas[] = Transaction::create([
                    'account_id' => $account->id,
                    'user_id' => $connection->user_id,
                    'id_externo' => $idExterno,
                    'data' => $dto->data,
                    'descricao' => $dto->descricao,
                    'descricao_normalizada' => NormalizadorDescricao::normalizar($dto->descricao),
                    'valor_centavos' => $dto->valorCentavos,
                    'tipo' => $dto->tipo,
                    'categoria_origem' => Transaction::ORIGEM_NAO_CATEGORIZADA,
                ]);
                $resumo->novas++;
            } catch (QueryException $e) {
                if ($this->ehViolacaoDeUnicidade($e)) {
                    $resumo->duplicadas++; // corrida com outra sync

                    continue;
                }
                throw $e;
            }
        }

        // 3) Categorização (RN3) somente nas novas.
        foreach ($novas as $tx) {
            if ($tx->tipo === Transaction::TIPO_ENTRADA) {
                $tx->category_id = $receitasId;
                $tx->categoria_origem = Transaction::ORIGEM_REGRA_PADRAO;
                $tx->save();

                continue;
            }

            $decisao = Categorizador::categorizar($tx->descricao_normalizada, $regras);

            if ($decisao !== null) {
                $tx->category_id = $decisao['category_id'];
                $tx->categoria_origem = $decisao['origem'];
                $resumo->categorizadas++;
            } else {
                $tx->category_id = $outrosId;
                $tx->categoria_origem = Transaction::ORIGEM_REGRA_PADRAO;
            }

            $tx->save();
        }

        // 4) Transferências próprias (RN2), no escopo do usuário.
        $pares = $this->detectar->executar((int) $connection->user_id);
        $resumo->transferenciasPareadas = $pares;
        $resumo->ignoradas = $pares * 2;

        $connection->forceFill([
            'status' => Connection::STATUS_ATIVA,
            'ultima_sincronizacao_em' => Carbon::now(),
            'erro_codigo' => null,
            'erro_mensagem' => null,
        ])->save();

        return $resumo;
    }

    private function namespace(Connection $connection, string $rawId): string
    {
        return "{$connection->provider}:{$connection->conexao_ref}:{$rawId}";
    }

    /** Janela padrão da sync manual: 1º dia do mês anterior. */
    private function janelaPadrao(): \DateTimeImmutable
    {
        return Carbon::now(config('app.timezone'))
            ->startOfMonth()
            ->subMonth()
            ->toDateTimeImmutable();
    }

    private function ehViolacaoDeUnicidade(QueryException $e): bool
    {
        return ($e->errorInfo[1] ?? null) === 1062;
    }
}
