<?php

namespace App\Domain;

use App\Models\CategoryRule;
use App\Models\Transaction;

/**
 * Motor de categorização determinístico (RN3): regras do usuário antes das
 * padrão; dentro do escopo, keyword mais longa vence, depois menor prioridade,
 * depois menor id. Sem correspondência, a decisão é de quem chama (Outros).
 *
 * Não conhece banco nem HTTP — recebe regras já carregadas.
 */
final class Categorizador
{
    /**
     * @param  iterable<CategoryRule>  $regras
     * @return array{category_id:int, origem:string}|null
     */
    public static function categorizar(string $descricaoNormalizada, iterable $regras): ?array
    {
        if ($descricaoNormalizada === '') {
            return null;
        }

        $candidatas = [];

        foreach ($regras as $regra) {
            if (! $regra->ativa) {
                continue;
            }

            $keyword = (string) $regra->palavra_chave_normalizada;

            if ($keyword === '' || ! str_contains($descricaoNormalizada, $keyword)) {
                continue;
            }

            $candidatas[] = $regra;
        }

        if ($candidatas === []) {
            return null;
        }

        usort($candidatas, function (CategoryRule $a, CategoryRule $b): int {
            // 1) regra do usuário antes da padrão
            $escopo = self::pesoEscopo($a) <=> self::pesoEscopo($b);
            if ($escopo !== 0) {
                return $escopo;
            }

            // 2) keyword mais longa vence (mais específica)
            $tamanho = mb_strlen($b->palavra_chave_normalizada) <=> mb_strlen($a->palavra_chave_normalizada);
            if ($tamanho !== 0) {
                return $tamanho;
            }

            // 3) menor prioridade vence
            $prioridade = $a->prioridade <=> $b->prioridade;
            if ($prioridade !== 0) {
                return $prioridade;
            }

            // 4) menor id desempata (determinístico)
            return $a->id <=> $b->id;
        });

        $vencedora = $candidatas[0];

        return [
            'category_id' => $vencedora->category_id,
            'origem' => $vencedora->escopo === CategoryRule::ESCOPO_USUARIO
                ? Transaction::ORIGEM_REGRA_USUARIO
                : Transaction::ORIGEM_REGRA_PADRAO,
        ];
    }

    private static function pesoEscopo(CategoryRule $regra): int
    {
        return $regra->escopo === CategoryRule::ESCOPO_USUARIO ? 0 : 1;
    }
}
