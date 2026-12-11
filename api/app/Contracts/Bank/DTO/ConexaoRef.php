<?php

namespace App\Contracts\Bank\DTO;

/**
 * Referência opaca a uma conexão no provedor. O provedor não conhece o banco
 * de dados do app; recebe esta referência já escopada e devolve DTOs.
 */
final readonly class ConexaoRef
{
    public function __construct(
        public string $providerId,
        public string $conexaoId,
        public int $userId,
    ) {}
}
