<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\PreparaApi;
use Tests\TestCase;

/**
 * Trava o contrato consumido pelo app (app/src/api/types.ts). Se um campo
 * esperado pelo front mudar de nome ou desaparecer, este teste quebra.
 */
class ContratoAppTest extends TestCase
{
    use PreparaApi, RefreshDatabase;

    public function test_conexao_tem_os_campos_esperados_pelo_app(): void
    {
        $this->semearCatalogo();
        $user = $this->usuario();
        $headers = $this->auth($user);

        $criada = $this->withHeaders($headers)
            ->postJson('/api/conexoes', ['banco_codigo' => 'alfa'])
            ->assertCreated()
            ->assertJsonStructure(['id', 'banco_codigo', 'banco_nome', 'status', 'consentimento_em', 'expira_em', 'ultima_sincronizacao_em', 'erro_mensagem', 'consentimento_simulado'])
            ->json();

        $this->withHeaders($headers)
            ->getJson('/api/conexoes')
            ->assertOk()
            ->assertJsonStructure(['data' => [['id', 'banco_codigo', 'banco_nome', 'status', 'consentimento_em', 'expira_em', 'ultima_sincronizacao_em', 'erro_mensagem']]])
            ->assertJsonPath('data.0.id', $criada['id']);
    }

    public function test_categorias_tem_ordem_e_regras_tem_categoria(): void
    {
        $this->semearCatalogo();
        $user = $this->usuario();
        $headers = $this->auth($user);

        $this->withHeaders($headers)
            ->getJson('/api/categorias')
            ->assertOk()
            ->assertJsonStructure(['data' => [['id', 'slug', 'nome', 'icone', 'cor', 'is_sistema', 'ordem']]]);

        $categoria = $this->categoria('mercado');
        $this->withHeaders($headers)
            ->postJson('/api/regras', ['palavra_chave' => 'padaria teste', 'categoria_id' => $categoria])
            ->assertCreated()
            ->assertJsonStructure(['id', 'palavra_chave', 'categoria_id', 'categoria' => ['id', 'nome'], 'escopo', 'prioridade', 'ativa']);
    }

    public function test_patch_de_transacao_retorna_a_transacao_com_regra_criada(): void
    {
        $this->semearCatalogo();
        $user = $this->usuario();
        $conta = $this->conta($user);
        $tx = $this->transacao($user, $conta, 'saida', 5000, '2026-01-10', 'PAGTO LOJA ABC');

        $this->withHeaders($this->auth($user))
            ->patchJson("/api/transacoes/{$tx->id}/categoria", [
                'categoria_id' => $this->categoria('lazer'),
                'criar_regra' => true,
            ])
            ->assertOk()
            ->assertJsonStructure(['id', 'descricao', 'valor_centavos', 'tipo', 'categoria', 'categoria_origem', 'conta_id', 'ignorada', 'ignorada_motivo', 'regra_criada' => ['id', 'palavra_chave', 'categoria_id']]);

        $this->withHeaders($this->auth($user))
            ->patchJson("/api/transacoes/{$tx->id}/ignorar", ['ignorada' => true])
            ->assertOk()
            ->assertJsonStructure(['id', 'ignorada', 'ignorada_motivo']);
    }

    public function test_orcamento_e_dashboard_tem_progresso_e_alerta(): void
    {
        $this->semearCatalogo();
        $user = $this->usuario(500000);
        $conta = $this->conta($user);
        $mercado = $this->categoria('mercado');
        $this->transacao($user, $conta, 'saida', 90000, '2026-01-10', 'SUPERMERCADO', $mercado);

        $this->withHeaders($this->auth($user))
            ->putJson('/api/orcamentos/2026-01/geral', ['limite_centavos' => 100000])
            ->assertOk()
            ->assertJsonStructure(['escopo', 'categoria_id', 'categoria_nome', 'limite_centavos', 'gasto_centavos', 'percentual', 'alerta'])
            ->assertJsonPath('alerta', 'atencao');

        $this->withHeaders($this->auth($user))
            ->getJson('/api/dashboard?mes=2026-01')
            ->assertOk()
            ->assertJsonStructure([
                'mes', 'renda_mensal_centavos', 'renda_informada', 'gastos_centavos',
                'saldo_disponivel_centavos', 'entradas_recebidas_centavos', 'total_transacoes',
                'categorias' => [['id', 'nome', 'gasto_centavos', 'percentual']],
                'alertas' => [['escopo', 'categoria_id', 'categoria_nome', 'nivel', 'percentual']],
                'ultima_sincronizacao_em',
            ]);
    }
}
