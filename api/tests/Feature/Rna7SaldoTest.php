<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\PreparaApi;
use Tests\TestCase;

class Rna7SaldoTest extends TestCase
{
    use PreparaApi, RefreshDatabase;

    private function dashboard(User $user, string $mes = '2026-01'): array
    {
        return $this->withHeaders($this->auth($user))
            ->getJson("/api/dashboard?mes={$mes}")
            ->assertOk()
            ->json();
    }

    public function test_saldo_e_renda_menos_gastos(): void
    {
        $this->semearCatalogo();
        $user = $this->usuario(500000);
        $conta = $this->conta($user);
        $this->transacao($user, $conta, 'saida', 320000, '2026-01-10', 'SUPERMERCADO');

        $d = $this->dashboard($user);

        $this->assertTrue($d['renda_informada']);
        $this->assertSame(320000, $d['gastos_centavos']);
        $this->assertSame(180000, $d['saldo_disponivel_centavos']);
    }

    public function test_saldo_pode_ficar_negativo(): void
    {
        $this->semearCatalogo();
        $user = $this->usuario(100000);
        $conta = $this->conta($user);
        $this->transacao($user, $conta, 'saida', 100250, '2026-01-10', 'COMPRA GRANDE');

        $this->assertSame(-250, $this->dashboard($user)['saldo_disponivel_centavos']);
    }

    public function test_renda_nao_informada_retorna_saldo_nulo(): void
    {
        $this->semearCatalogo();
        $user = $this->usuario(); // renda NULL

        $d = $this->dashboard($user);

        $this->assertFalse($d['renda_informada']);
        $this->assertNull($d['saldo_disponivel_centavos']);
    }

    public function test_transacao_ignorada_nao_entra_no_saldo(): void
    {
        $this->semearCatalogo();
        $user = $this->usuario(500000);
        $conta = $this->conta($user);
        $this->transacao($user, $conta, 'saida', 320000, '2026-01-10', 'SUPERMERCADO');
        $ignorada = $this->transacao($user, $conta, 'saida', 50000, '2026-01-11', 'IGNORAR MANUAL');
        $ignorada->forceFill(['ignorada' => true, 'ignorada_motivo' => 'manual'])->save();

        $d = $this->dashboard($user);

        $this->assertSame(320000, $d['gastos_centavos']);
        $this->assertSame(180000, $d['saldo_disponivel_centavos']);
    }

    public function test_fronteira_de_mes(): void
    {
        $this->semearCatalogo();
        $user = $this->usuario(500000);
        $conta = $this->conta($user);
        $this->transacao($user, $conta, 'saida', 10000, '2026-01-01', 'DIA UM');
        $this->transacao($user, $conta, 'saida', 20000, '2026-01-31', 'ULTIMO DIA');
        $this->transacao($user, $conta, 'saida', 40000, '2026-02-01', 'PROXIMO MES');

        $this->assertSame(30000, $this->dashboard($user, '2026-01')['gastos_centavos']);
        $this->assertSame(40000, $this->dashboard($user, '2026-02')['gastos_centavos']);
    }

    public function test_renda_pode_ser_definida_e_limpa(): void
    {
        $this->semearCatalogo();
        $user = $this->usuario();
        $headers = $this->auth($user);

        $this->withHeaders($headers)->putJson('/api/me/renda', ['renda_mensal_centavos' => 750000])
            ->assertOk()->assertJsonPath('renda_informada', true);

        $this->withHeaders($headers)->putJson('/api/me/renda', ['renda_mensal_centavos' => null])
            ->assertOk()->assertJsonPath('renda_informada', false);
    }

    public function test_valor_monetario_decimal_e_rejeitado(): void
    {
        $this->semearCatalogo();
        $user = $this->usuario();

        $this->withHeaders($this->auth($user))
            ->putJson('/api/me/renda', ['renda_mensal_centavos' => 12.34])
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'VALOR_MONETARIO_INVALIDO');
    }
}
