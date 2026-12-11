<?php

namespace App\Contracts\Bank\DTO;

/** Banco disponível no provedor (catálogo). */
final readonly class BancoDTO
{
    public function __construct(
        public string $codigo,
        public string $nome,
        public ?string $logoUrl = null,
    ) {}
}
