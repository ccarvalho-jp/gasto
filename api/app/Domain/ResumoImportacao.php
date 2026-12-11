<?php

namespace App\Domain;

/** Resumo de uma importação; fecha por construção: recebidas = novas + duplicadas + erros. */
final class ResumoImportacao
{
    public int $recebidas = 0;

    public int $novas = 0;

    public int $duplicadas = 0;

    /** Transações marcadas como ignoradas nesta execução. */
    public int $ignoradas = 0;

    /** Novas transações que saíram com categoria automática (não "Outros"). */
    public int $categorizadas = 0;

    /** Pares de transferência própria detectados. */
    public int $transferenciasPareadas = 0;

    public int $erros = 0;

    /** @return array<string,int> */
    public function paraArray(): array
    {
        return [
            'recebidas' => $this->recebidas,
            'novas' => $this->novas,
            'duplicadas' => $this->duplicadas,
            'ignoradas' => $this->ignoradas,
            'categorizadas' => $this->categorizadas,
            'transferencias_pareadas' => $this->transferenciasPareadas,
            'erros' => $this->erros,
        ];
    }
}
