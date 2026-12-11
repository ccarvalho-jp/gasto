<?php

namespace Tests\Feature;

use App\Models\Budget;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\PreparaApi;
use Tests\TestCase;

class Rna5OrcamentoTest extends TestCase
{
    use PreparaApi, RefreshDatabase;

    public function test_geral_e_categoria_convivem_e_upsert_nao_duplica(): void
    {
        $this->semearCatalogo();
        $user = $this->usuario();
        $headers = $this->auth($user);
        $mercado = $this->categoria('mercado');

        $this->withHeaders($headers)->putJson('/api/orcamentos/2026-01/geral', ['limite_centavos' => 250000])->assertOk();
        $this->withHeaders($headers)->putJson("/api/orcamentos/2026-01/categorias/{$mercado}", ['limite_centavos' => 100000])->assertOk();

        // Repetir não duplica.
        $this->withHeaders($headers)->putJson('/api/orcamentos/2026-01/geral', ['limite_centavos' => 300000])->assertOk();
        $this->withHeaders($headers)->putJson("/api/orcamentos/2026-01/categorias/{$mercado}", ['limite_centavos' => 120000])->assertOk();

        $this->assertSame(2, Budget::where('user_id', $user->id)->count());
        $this->assertSame(300000, Budget::whereNull('category_id')->value('limite_centavos'));
        $this->assertSame(120000, Budget::where('category_id', $mercado)->value('limite_centavos'));
    }

    public function test_progresso_e_gasto_sobre_limite(): void
    {
        $this->semearCatalogo();
        $user = $this->usuario();
        $conta = $this->conta($user);
        $mercado = $this->categoria('mercado');

        $this->transacao($user, $conta, 'saida', 30000, '2026-01-10', 'SUPERMERCADO', $mercado);
        $this->transacao($user, $conta, 'entrada', 99999, '2026-01-05', 'SALARIO', $this->categoria('receitas'));

        $this->withHeaders($this->auth($user))
            ->putJson("/api/orcamentos/2026-01/categorias/{$mercado}", ['limite_centavos' => 100000])
            ->assertOk();

        $resposta = $this->withHeaders($this->auth($user))
            ->getJson('/api/orcamentos?mes=2026-01')
            ->assertOk()
            ->json();

        $item = collect($resposta['data'])->firstWhere('categoria_id', $mercado);

        $this->assertSame(30000, $item['gasto_centavos']);
        $this->assertSame(30, $item['percentual']);
        $this->assertSame('ok', $item['alerta']);
    }

    public function test_delete_remove_o_orcamento(): void
    {
        $this->semearCatalogo();
        $user = $this->usuario();
        $headers = $this->auth($user);
        $mercado = $this->categoria('mercado');

        $this->withHeaders($headers)->putJson("/api/orcamentos/2026-01/categorias/{$mercado}", ['limite_centavos' => 100000])->assertOk();
        $this->withHeaders($headers)->deleteJson("/api/orcamentos/2026-01/categorias/{$mercado}")->assertNoContent();

        $this->assertSame(0, Budget::where('user_id', $user->id)->count());
    }

    public function test_mes_invalido_retorna_422(): void
    {
        $this->semearCatalogo();
        $user = $this->usuario();

        $this->withHeaders($this->auth($user))
            ->getJson('/api/orcamentos?mes=2026-13')
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'MES_INVALIDO');
    }

    public function test_limite_negativo_retorna_422(): void
    {
        $this->semearCatalogo();
        $user = $this->usuario();

        $this->withHeaders($this->auth($user))
            ->putJson('/api/orcamentos/2026-01/geral', ['limite_centavos' => -1])
            ->assertStatus(422);
    }
}
