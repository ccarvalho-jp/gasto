<?php

namespace App\Contracts\Bank\DTO;

/** Conta bancária devolvida pelo provedor. `idExterno` é cru (sem namespace). */
final readonly class ContaBancariaDTO
{
    public function __construct(
        public string $idExterno,
        public string $nome,
        public string $tipo, // corrente | poupanca
        public ?int $saldoCentavos,
        public string $moeda = 'BRL',
    ) {}
}
