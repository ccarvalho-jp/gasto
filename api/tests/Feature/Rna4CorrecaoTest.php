<?php

namespace Tests\Feature;

use App\Models\CategoryRule;
use App\Models\Transaction;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\PreparaApi;
use Tests\TestCase;

class Rna4CorrecaoTest extends TestCase
{
    use PreparaApi, RefreshDatabase;

    public function test_corrigir_sem_criar_regra_nao_cria_regra(): void
    {
        $this->semearCatalogo();
        $user = $this->usuario();
        $conta = $this->conta($user);
        $tx = $this->transacao($user, $conta, 'saida', 5000, '2026-01-10', 'SUPERMERCADO X');

        $this->withHeaders($this->auth($user))
            ->patchJson("/api/transacoes/{$tx->id}/categoria", ['categoria_id' => $this->categoria('lazer')])
            ->assertOk()
            ->assertJsonPath('transacao.categoria_origem', 'usuario')
            ->assertJsonPath('regra_criada', null);

        $this->assertSame(0, CategoryRule::where('user_id', $user->id)->count());
    }

    public function test_criar_regra_aplica_retroativamente_sem_tocar_no_manual(): void
    {
        $this->semearCatalogo();
        $user = $this->usuario();
        $conta = $this->conta($user);

        $tx1 = $this->transacao($user, $conta, 'saida', 5000, '2026-01-10', 'PAGTO LOJA ABC');
        $tx2 = $this->transacao($user, $conta, 'saida', 6000, '2026-01-11', 'PAGTO LOJA ABC');
        $tx3 = $this->transacao($user, $conta, 'saida', 7000, '2026-01-12', 'PAGTO LOJA ABC');
        $manual = $this->transacao($user, $conta, 'saida', 8000, '2026-01-13', 'PAGTO LOJA ABC', $this->categoria('saude'), Transaction::ORIGEM_USUARIO);

        $this->withHeaders($this->auth($user))
            ->patchJson("/api/transacoes/{$tx1->id}/categoria", [
                'categoria_id' => $this->categoria('lazer'),
                'criar_regra' => true,
                'aplicar_retroativo' => true,
            ])
            ->assertOk()
            ->assertJsonPath('regra_criada.categoria_id', $this->categoria('lazer'));

        $this->assertSame(1, CategoryRule::where('user_id', $user->id)->count());

        foreach ([$tx2, $tx3] as $t) {
            $this->assertSame($this->categoria('lazer'), $t->fresh()->category_id);
            $this->assertSame(Transaction::ORIGEM_REGRA_USUARIO, $t->fresh()->categoria_origem);
        }

        $this->assertSame($this->categoria('saude'), $manual->fresh()->category_id);
        $this->assertSame(Transaction::ORIGEM_USUARIO, $manual->fresh()->categoria_origem);
    }

    public function test_keyword_indeterminada_exige_informacao_manual(): void
    {
        $this->semearCatalogo();
        $user = $this->usuario();
        $conta = $this->conta($user);
        $tx = $this->transacao($user, $conta, 'saida', 5000, '2026-01-10', 'PAGTO 0000 COMPRA');

        $this->withHeaders($this->auth($user))
            ->patchJson("/api/transacoes/{$tx->id}/categoria", [
                'categoria_id' => $this->categoria('lazer'),
                'criar_regra' => true,
            ])
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'PALAVRA_CHAVE_OBRIGATORIA');
    }

    public function test_regra_de_outro_usuario_nao_existe(): void
    {
        $this->semearCatalogo();
        $dono = $this->usuario();
        $outro = $this->usuario();
        $regra = CategoryRule::create([
            'user_id' => $dono->id,
            'escopo' => CategoryRule::ESCOPO_USUARIO,
            'palavra_chave' => 'loja abc',
            'palavra_chave_normalizada' => 'loja abc',
            'category_id' => $this->categoria('lazer'),
            'prioridade' => 50,
            'ativa' => true,
        ]);

        $this->withHeaders($this->auth($outro))
            ->patchJson("/api/regras/{$regra->id}", ['ativa' => false])
            ->assertStatus(404);
    }
}
