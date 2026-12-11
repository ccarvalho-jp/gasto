<?php

namespace Tests\Unit;

use App\Domain\PareadorTransferencia;
use PHPUnit\Framework\TestCase;

class PareadorTransferenciaTest extends TestCase
{
    /** @return array<string,mixed> */
    private function tx(int $id, int $conta, string $tipo, int $valor, string $data, string $desc, int $user = 1): array
    {
        return [
            'id' => $id,
            'user_id' => $user,
            'account_id' => $conta,
            'tipo' => $tipo,
            'valor_centavos' => $valor,
            'data' => $data,
            'descricao_normalizada' => $desc,
        ];
    }

    public function test_par_valido_e_pareado(): void
    {
        $pares = PareadorTransferencia::parear([
            $this->tx(1, 10, 'saida', 50000, '2026-01-13', 'pix transfer enviado'),
            $this->tx(2, 20, 'entrada', 50000, '2026-01-14', 'pix transfer recebido'),
        ]);

        $this->assertSame([[1, 2]], $pares);
    }

    public function test_ponta_unica_nao_pareia(): void
    {
        $pares = PareadorTransferencia::parear([
            $this->tx(1, 10, 'saida', 50000, '2026-01-13', 'ted 0000'),
        ]);

        $this->assertSame([], $pares);
    }

    public function test_mesma_conta_nao_pareia(): void
    {
        $pares = PareadorTransferencia::parear([
            $this->tx(1, 10, 'saida', 50000, '2026-01-13', 'pix transfer'),
            $this->tx(2, 10, 'entrada', 50000, '2026-01-14', 'pix transfer'),
        ]);

        $this->assertSame([], $pares);
    }

    public function test_mesmo_tipo_nao_pareia(): void
    {
        $pares = PareadorTransferencia::parear([
            $this->tx(1, 10, 'saida', 50000, '2026-01-13', 'pix transfer'),
            $this->tx(2, 20, 'saida', 50000, '2026-01-14', 'pix transfer'),
        ]);

        $this->assertSame([], $pares);
    }

    public function test_valores_diferentes_nao_pareiam(): void
    {
        $pares = PareadorTransferencia::parear([
            $this->tx(1, 10, 'saida', 50000, '2026-01-13', 'ted'),
            $this->tx(2, 20, 'entrada', 49990, '2026-01-13', 'ted'),
        ]);

        $this->assertSame([], $pares);
    }

    public function test_fronteira_da_janela_de_3_dias(): void
    {
        $tres = PareadorTransferencia::parear([
            $this->tx(1, 10, 'saida', 50000, '2026-01-10', 'pix transfer'),
            $this->tx(2, 20, 'entrada', 50000, '2026-01-13', 'pix transfer'),
        ]);
        $this->assertSame([[1, 2]], $tres);

        $quatro = PareadorTransferencia::parear([
            $this->tx(1, 10, 'saida', 50000, '2026-01-10', 'pix transfer'),
            $this->tx(2, 20, 'entrada', 50000, '2026-01-14', 'pix transfer'),
        ]);
        $this->assertSame([], $quatro);
    }

    public function test_lexico_obrigatorio(): void
    {
        $pares = PareadorTransferencia::parear([
            $this->tx(1, 10, 'saida', 50000, '2026-01-10', 'compra loja x'),
            $this->tx(2, 20, 'entrada', 50000, '2026-01-10', 'estorno loja y'),
        ]);

        $this->assertSame([], $pares);
    }

    public function test_duas_saidas_iguais_e_uma_entrada_pareia_apenas_uma(): void
    {
        $pares = PareadorTransferencia::parear([
            $this->tx(1, 10, 'saida', 50000, '2026-01-10', 'pix transfer'),
            $this->tx(2, 11, 'saida', 50000, '2026-01-10', 'pix transfer'),
            $this->tx(3, 20, 'entrada', 50000, '2026-01-10', 'pix transfer'),
        ]);

        $this->assertCount(1, $pares);
    }

    public function test_usuarios_diferentes_nao_pareiam(): void
    {
        $pares = PareadorTransferencia::parear([
            $this->tx(1, 10, 'saida', 50000, '2026-01-10', 'pix transfer', user: 1),
            $this->tx(2, 20, 'entrada', 50000, '2026-01-10', 'pix transfer', user: 2),
        ]);

        $this->assertSame([], $pares);
    }
}
