<?php

namespace App\Domain;

/**
 * Detecção de transferências entre contas do próprio usuário (RN2).
 *
 * Pareia uma saída com uma entrada quando: mesmo usuário, contas diferentes,
 * tipos opostos, valor idêntico, diferença de data ≤ 3 dias e ao menos uma
 * descrição com léxico de transferência. Determinístico e 1:1.
 *
 * Puro: recebe dados já carregados e devolve apenas os pares de ids.
 */
final class PareadorTransferencia
{
    public const JANELA_DIAS = 3;

    /** Termos que caracterizam movimentação entre contas. */
    private const LEXICO = [
        'transfer', 'ted', 'doc', 'pix', 'entre contas',
        'mesma titularidade', 'aplicacao', 'resgate',
    ];

    /**
     * @param  iterable<array{id:int,user_id:int,account_id:int,tipo:string,valor_centavos:int,data:string,descricao_normalizada:string}>  $transacoes
     * @return list<array{0:int,1:int}> pares [id_saida, id_entrada]
     */
    public static function parear(iterable $transacoes): array
    {
        $saidas = [];
        $entradas = [];

        foreach ($transacoes as $t) {
            $item = [
                'id' => (int) $t['id'],
                'user_id' => (int) $t['user_id'],
                'account_id' => (int) $t['account_id'],
                'valor' => (int) $t['valor_centavos'],
                'ts' => strtotime($t['data']),
                'normalizada' => $t['descricao_normalizada'] ?? '',
            ];

            if (($t['tipo'] ?? null) === 'saida') {
                $saidas[] = $item;
            } elseif (($t['tipo'] ?? null) === 'entrada') {
                $entradas[] = $item;
            }
        }

        // Ordem determinística das saídas: valor desc, data, id.
        usort($saidas, function (array $a, array $b): int {
            return [$b['valor'], $a['ts'], $a['id']] <=> [$a['valor'], $b['ts'], $b['id']];
        });

        $usadas = [];
        $pares = [];

        foreach ($saidas as $saida) {
            $melhor = null;
            $melhorDelta = PHP_INT_MAX;

            foreach ($entradas as $i => $entrada) {
                if (isset($usadas[$i])) {
                    continue;
                }
                if ($entrada['user_id'] !== $saida['user_id']) {
                    continue;
                }
                if ($entrada['account_id'] === $saida['account_id']) {
                    continue;
                }
                if ($entrada['valor'] !== $saida['valor']) {
                    continue;
                }

                $delta = abs($entrada['ts'] - $saida['ts']);
                if ($delta > self::JANELA_DIAS * 86400) {
                    continue;
                }
                if (! self::temLexico($saida['normalizada']) && ! self::temLexico($entrada['normalizada'])) {
                    continue;
                }

                if ($delta < $melhorDelta || ($delta === $melhorDelta && $melhor !== null && $entrada['id'] < $entradas[$melhor]['id'])) {
                    $melhor = $i;
                    $melhorDelta = $delta;
                }
            }

            if ($melhor !== null) {
                $usadas[$melhor] = true;
                $pares[] = [$saida['id'], $entradas[$melhor]['id']];
            }
        }

        return $pares;
    }

    public static function temLexico(string $descricaoNormalizada): bool
    {
        foreach (self::LEXICO as $termo) {
            if (str_contains($descricaoNormalizada, $termo)) {
                return true;
            }
        }

        return false;
    }
}
