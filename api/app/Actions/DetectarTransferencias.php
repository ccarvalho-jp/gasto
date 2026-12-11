<?php

namespace App\Actions;

use App\Domain\PareadorTransferencia;
use App\Models\Transaction;
use Illuminate\Support\Facades\DB;

/**
 * Detecção de transferências entre contas do próprio usuário (RN2).
 *
 * Roda no escopo do usuário (uma transferência pode cruzar conexões/bancos
 * diferentes) e é idempotente: transações já pareadas ou ignoradas ficam de fora.
 * Devolve apenas os pares recém-criados.
 */
final class DetectarTransferencias
{
    /** @return int número de pares criados nesta execução */
    public function executar(int $userId): int
    {
        $candidatas = Transaction::query()
            ->where('user_id', $userId)
            ->where('ignorada', false)
            ->whereNull('par_transferencia_id')
            ->get(['id', 'user_id', 'account_id', 'tipo', 'valor_centavos', 'data', 'descricao_normalizada'])
            ->map(fn (Transaction $t) => [
                'id' => $t->id,
                'user_id' => $t->user_id,
                'account_id' => $t->account_id,
                'tipo' => $t->tipo,
                'valor_centavos' => $t->valor_centavos,
                'data' => $t->data->format('Y-m-d'),
                'descricao_normalizada' => $t->descricao_normalizada,
            ])
            ->all();

        $pares = PareadorTransferencia::parear($candidatas);

        foreach ($pares as [$saidaId, $entradaId]) {
            DB::transaction(function () use ($saidaId, $entradaId) {
                Transaction::whereKey($saidaId)->update([
                    'ignorada' => true,
                    'ignorada_motivo' => Transaction::MOTIVO_TRANSFERENCIA,
                    'par_transferencia_id' => $entradaId,
                ]);
                Transaction::whereKey($entradaId)->update([
                    'ignorada' => true,
                    'ignorada_motivo' => Transaction::MOTIVO_TRANSFERENCIA,
                    'par_transferencia_id' => $saidaId,
                ]);
            });
        }

        return count($pares);
    }

    /**
     * Desfaz o par de uma transação (RN2): limpa as duas pontas para o total
     * não ficar assimétrico. Não faz nada se não houver par.
     */
    public function desfazerPar(Transaction $transacao): void
    {
        if ($transacao->par_transferencia_id === null) {
            return;
        }

        DB::transaction(function () use ($transacao) {
            Transaction::whereKey($transacao->par_transferencia_id)->update([
                'ignorada' => false,
                'ignorada_motivo' => null,
                'par_transferencia_id' => null,
            ]);
            $transacao->forceFill([
                'ignorada' => false,
                'ignorada_motivo' => null,
                'par_transferencia_id' => null,
            ])->save();
        });
    }
}
