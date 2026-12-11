<?php

namespace App\Contracts\Bank;

use App\Contracts\Bank\DTO\BancoDTO;
use App\Contracts\Bank\DTO\ConexaoRef;
use App\Contracts\Bank\DTO\ContaBancariaDTO;
use App\Contracts\Bank\DTO\TransacaoBancariaDTO;

/**
 * Contrato da camada de integração bancária. O domínio só conhece estes
 * três métodos e DTOs neutros: trocar MockProvider por PluggyProvider é uma
 * mudança de binding no container, sem tocar em regras, endpoints ou testes.
 */
interface BankProvider
{
    /** @return BancoDTO[] */
    public function listarBancos(): array;

    /** @return ContaBancariaDTO[] */
    public function listarContas(ConexaoRef $conexao): array;

    /** @return TransacaoBancariaDTO[] */
    public function listarTransacoes(ConexaoRef $conexao, \DateTimeImmutable $desde): array;
}
