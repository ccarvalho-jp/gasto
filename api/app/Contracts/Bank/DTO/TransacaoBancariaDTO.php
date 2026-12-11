<?php

namespace App\Contracts\Bank\DTO;

/**
 * Transação devolvida pelo provedor. `valorCentavos` é sempre positivo;
 * o sinal vem de `tipo`. Datas em `Y-m-d`.
 */
final readonly class TransacaoBancariaDTO
{
    public function __construct(
        public string $idExterno,
        public string $contaIdExterno,
        public string $data,
        public string $descricao,
        public int $valorCentavos,
        public string $tipo, // entrada | saida
        public string $moeda = 'BRL',
    ) {}
}
