<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\PreparaApi;
use Tests\TestCase;

class Rna6AlertaTest extends TestCase
{
    use PreparaApi, RefreshDatabase;

    /** @return array<string,mixed> */
    private function comGasto(int $gastoCentavos, int $limiteCentavos): array
    {
        $this->semearCatalogo();
        $user = $this->usuario();
        $conta = $this->conta($user);
        $mercado = $this->categoria('mercado');

        $this->transacao($user, $conta, 'saida', $gastoCentavos, '2026-01-10', 'SUPERMERCADO', $mercado);

        $this->withHeaders($this->auth($user))
            ->putJson("/api/orcamentos/2026-01/categorias/{$mercado}", ['limite_centavos' => $limiteCentavos])
            ->assertOk();

        return $this->withHeaders($this->auth($user))
            ->getJson('/api/orcamentos?mes=2026-01')
            ->assertOk()
            ->json();
    }

    private function nivel(array $resposta, int $categoriaId): string
    {
        return collect($resposta['data'])->firstWhere('categoria_id', $categoriaId)['alerta'];
    }

    public function test_abaixo_de_80_e_ok(): void
    {
        $r = $this->comGasto(7999, 10000);
        $this->assertSame('ok', $this->nivel($r, $this->categoria('mercado')));
    }

    public function test_exatamente_80_e_atencao(): void
    {
        $r = $this->comGasto(8000, 10000);
        $this->assertSame('atencao', $this->nivel($r, $this->categoria('mercado')));
    }

    public function test_99_e_atencao_e_100_e_estourado(): void
    {
        $this->assertSame('atencao', $this->nivel($this->comGasto(9900, 10000), $this->categoria('mercado')));
        $this->assertSame('estourado', $this->nivel($this->comGasto(10000, 10000), $this->categoria('mercado')));
        $this->assertSame('estourado', $this->nivel($this->comGasto(12000, 10000), $this->categoria('mercado')));
    }

    public function test_sem_orcamento_nao_ha_alerta(): void
    {
        $this->semearCatalogo();
        $user = $this->usuario();
        $conta = $this->conta($user);
        $this->transacao($user, $conta, 'saida', 50000, '2026-01-10', 'SUPERMERCADO', $this->categoria('mercado'));

        $dashboard = $this->withHeaders($this->auth($user))
            ->getJson('/api/dashboard?mes=2026-01')->assertOk()->json();

        $this->assertSame([], $dashboard['alertas']);
    }

    public function test_alerta_aparece_no_dashboard(): void
    {
        $r = $this->comGasto(10000, 10000); // já montou o orçamento e o gasto
        $user = User::first();

        $dashboard = $this->withHeaders($this->auth($user))
            ->getJson('/api/dashboard?mes=2026-01')->assertOk()->json();

        $this->assertNotEmpty($dashboard['alertas']);
        $this->assertSame('estourado', $dashboard['alertas'][0]['nivel']);
    }
}
