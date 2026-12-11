<?php

namespace App\Actions;

use App\Domain\DerivadorPalavraChave;
use App\Domain\NormalizadorDescricao;
use App\Exceptions\PalavraChaveObrigatoriaException;
use App\Models\Category;
use App\Models\CategoryRule;
use App\Models\Transaction;
use Illuminate\Support\Facades\DB;

/**
 * Corrige a categoria de uma transação (RN4). A correção é sempre aplicada e
 * marcada como manual (`origem = usuario`), protegida de reexecução de regras.
 * Opcionalmente cria/atualiza uma regra do usuário e aplica retroativamente às
 * transações semelhantes que NÃO foram corrigidas manualmente.
 */
final class CorrigirCategoria
{
    public function executar(
        Transaction $transacao,
        Category $categoria,
        bool $criarRegra = false,
        bool $aplicarRetroativo = true,
        ?string $palavraChave = null,
    ): ?CategoryRule {
        DB::transaction(function () use ($transacao, $categoria) {
            $transacao->forceFill([
                'category_id' => $categoria->id,
                'categoria_origem' => Transaction::ORIGEM_USUARIO,
            ])->save();
        });

        if (! $criarRegra) {
            return null;
        }

        $keyword = $palavraChave !== null && trim($palavraChave) !== ''
            ? NormalizadorDescricao::normalizar($palavraChave)
            : DerivadorPalavraChave::derivar($transacao->descricao);

        if ($keyword === '') {
            throw new PalavraChaveObrigatoriaException();
        }

        return DB::transaction(function () use ($transacao, $categoria, $keyword, $aplicarRetroativo) {
            $regra = CategoryRule::updateOrCreate(
                [
                    'user_id' => $transacao->user_id,
                    'palavra_chave_normalizada' => $keyword,
                ],
                [
                    'escopo' => CategoryRule::ESCOPO_USUARIO,
                    'palavra_chave' => $keyword,
                    'category_id' => $categoria->id,
                    'prioridade' => 50, // regra do usuário já vence por escopo
                    'ativa' => true,
                ],
            );

            if ($aplicarRetroativo) {
                $this->aplicarRetroativo($transacao, $categoria, $keyword);
            }

            return $regra;
        });
    }

    private function aplicarRetroativo(Transaction $transacao, Category $categoria, string $keyword): void
    {
        $escapado = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $keyword);

        Transaction::query()
            ->where('user_id', $transacao->user_id)
            ->where('descricao_normalizada', 'like', "%{$escapado}%")
            ->where('categoria_origem', '!=', Transaction::ORIGEM_USUARIO)
            ->update([
                'category_id' => $categoria->id,
                'categoria_origem' => Transaction::ORIGEM_REGRA_USUARIO,
            ]);
    }
}
