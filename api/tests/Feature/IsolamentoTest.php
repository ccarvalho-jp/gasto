<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\PreparaApi;
use Tests\TestCase;

class IsolamentoTest extends TestCase
{
    use PreparaApi, RefreshDatabase;

    public function test_usuario_nao_acessa_transacao_de_outro(): void
    {
        $this->semearCatalogo();
        $dono = $this->usuario();
        $outro = $this->usuario();
        $conta = $this->conta($dono);
        $tx = $this->transacao($dono, $conta, 'saida', 5000, '2026-01-10', 'COMPRA');

        $this->withHeaders($this->auth($outro))
            ->getJson("/api/transacoes/{$tx->id}")
            ->assertStatus(404)
            ->assertJsonPath('error.code', 'NAO_ENCONTRADO');
    }

    public function test_lista_traz_apenas_transacoes_do_usuario(): void
    {
        $this->semearCatalogo();
        $a = $this->usuario();
        $b = $this->usuario();
        $this->transacao($a, $this->conta($a), 'saida', 5000, '2026-01-10', 'DO A');
        $this->transacao($b, $this->conta($b), 'saida', 7000, '2026-01-10', 'DO B');

        $resposta = $this->withHeaders($this->auth($a))->getJson('/api/transacoes?mes=2026-01')->json();

        $this->assertCount(1, $resposta['data']);
        $this->assertStringContainsString('DO A', $resposta['data'][0]['descricao']);
    }

    public function test_nao_desconecta_conexao_de_outro(): void
    {
        $this->semearCatalogo();
        $dono = $this->usuario();
        $outro = $this->usuario();
        $conexao = $this->conectar($dono);

        $this->withHeaders($this->auth($outro))
            ->deleteJson("/api/conexoes/{$conexao->id}")
            ->assertStatus(404);
    }
}
