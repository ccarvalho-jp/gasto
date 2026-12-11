<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\PreparaApi;
use Tests\TestCase;

class TransacoesFiltrosTest extends TestCase
{
    use PreparaApi, RefreshDatabase;

    public function test_filtra_por_tipo_categoria_conta_e_busca(): void
    {
        $this->semearCatalogo();
        $user = $this->usuario();
        $contaA = $this->conta($user, 'alfa');
        $contaB = $this->conta($user, 'beta');

        $this->transacao($user, $contaA, 'saida', 10000, '2026-01-10', 'SUPERMERCADO BOM PRECO', $this->categoria('mercado'));
        $this->transacao($user, $contaB, 'saida', 20000, '2026-01-11', 'IFOOD PEDIDO', $this->categoria('delivery'));
        $this->transacao($user, $contaA, 'entrada', 30000, '2026-01-05', 'SALARIO', $this->categoria('receitas'));

        $headers = $this->auth($user);

        $saidas = $this->withHeaders($headers)->getJson('/api/transacoes?mes=2026-01&tipo=saida')->json();
        $this->assertCount(2, $saidas['data']);

        $mercado = $this->withHeaders($headers)->getJson('/api/transacoes?mes=2026-01&categoria_id='.$this->categoria('mercado'))->json();
        $this->assertCount(1, $mercado['data']);

        $daContaB = $this->withHeaders($headers)->getJson("/api/transacoes?mes=2026-01&conta_id={$contaB->id}")->json();
        $this->assertCount(1, $daContaB['data']);

        $busca = $this->withHeaders($headers)->getJson('/api/transacoes?mes=2026-01&busca=ifood')->json();
        $this->assertCount(1, $busca['data']);
        $this->assertStringContainsString('IFOOD', $busca['data'][0]['descricao']);
    }

    public function test_paginacao_fixa_em_20(): void
    {
        $this->semearCatalogo();
        $user = $this->usuario();
        $conta = $this->conta($user);

        for ($i = 0; $i < 25; $i++) {
            $this->transacao($user, $conta, 'saida', 1000 + $i, '2026-01-10', "COMPRA {$i}");
        }

        $pagina = $this->withHeaders($this->auth($user))->getJson('/api/transacoes?mes=2026-01')->json();

        $this->assertCount(20, $pagina['data']);
        $this->assertSame(20, $pagina['meta']['per_page']);
        $this->assertSame(25, $pagina['meta']['total']);
    }

    public function test_mes_invalido_retorna_422(): void
    {
        $this->semearCatalogo();
        $user = $this->usuario();

        $this->withHeaders($this->auth($user))
            ->getJson('/api/transacoes?mes=abc')
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'MES_INVALIDO');
    }
}
