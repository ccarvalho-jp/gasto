<?php

namespace Tests\Feature;

use App\Domain\NormalizadorDescricao;
use App\Models\CategoryRule;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\PreparaApi;
use Tests\TestCase;

class Rna3CategorizacaoTest extends TestCase
{
    use PreparaApi, RefreshDatabase;

    private function importarAlfa(User $user): void
    {
        $conexao = $this->conectar($user, 'alfa');
        $this->withHeaders($this->auth($user))
            ->postJson("/api/conexoes/{$conexao->id}/sincronizar", ['desde' => '2025-11-01'])
            ->assertOk();
    }

    public function test_pelo_menos_80_por_cento_das_saidas_sao_auto_categorizadas(): void
    {
        $this->semearCatalogo();
        $this->usarProviderAncorado();
        $user = $this->usuario();
        $this->importarAlfa($user);

        $saidas = Transaction::where('user_id', $user->id)
            ->where('tipo', 'saida')
            ->where('ignorada', false)
            ->get();

        $outros = $this->categoria('outros');
        $auto = $saidas->filter(fn (Transaction $t) => $t->category_id !== $outros
            && $t->categoria_origem !== Transaction::ORIGEM_NAO_CATEGORIZADA)->count();

        $taxa = $auto / max(1, $saidas->count());

        $this->assertGreaterThanOrEqual(0.8, $taxa, "Taxa de auto-categorização {$taxa} abaixo de 80%");
        $this->assertSame(0, Transaction::where('user_id', $user->id)
            ->where('categoria_origem', Transaction::ORIGEM_NAO_CATEGORIZADA)->count());
    }

    public function test_descricao_ambigua_vai_para_outros(): void
    {
        $this->semearCatalogo();
        $this->usarProviderAncorado();
        $user = $this->usuario();
        $this->importarAlfa($user);

        $ambigua = Transaction::where('descricao', 'DEBITO DIVERSOS 4471')->first();

        $this->assertNotNull($ambigua);
        $this->assertSame($this->categoria('outros'), $ambigua->category_id);
    }

    public function test_entrada_nao_e_classificada_como_gasto(): void
    {
        $this->semearCatalogo();
        $this->usarProviderAncorado();
        $user = $this->usuario();
        $this->importarAlfa($user);

        $salario = Transaction::where('descricao', 'like', 'SALARIO%')->first();

        $this->assertSame('entrada', $salario->tipo);
        $this->assertSame($this->categoria('receitas'), $salario->category_id);

        $dashboard = $this->withHeaders($this->auth($user))
            ->getJson('/api/dashboard?mes=2026-01')->assertOk()->json();

        $gastosEsperados = (int) Transaction::where('user_id', $user->id)
            ->where('tipo', 'saida')->where('ignorada', false)
            ->whereBetween('data', ['2026-01-01', '2026-01-31'])
            ->sum('valor_centavos');

        $this->assertSame($gastosEsperados, $dashboard['gastos_centavos']);
        $this->assertGreaterThan(0, $dashboard['entradas_recebidas_centavos']);
    }

    public function test_regra_do_usuario_vence_no_import(): void
    {
        $this->semearCatalogo();
        $this->usarProviderAncorado();
        $user = $this->usuario();

        CategoryRule::create([
            'user_id' => $user->id,
            'escopo' => CategoryRule::ESCOPO_USUARIO,
            'palavra_chave' => 'supermercado',
            'palavra_chave_normalizada' => NormalizadorDescricao::normalizar('supermercado'),
            'category_id' => $this->categoria('lazer'),
            'prioridade' => 50,
            'ativa' => true,
        ]);

        $this->importarAlfa($user);

        $compra = Transaction::where('descricao', 'SUPERMERCADO BOM PRECO')->first();

        $this->assertSame($this->categoria('lazer'), $compra->category_id);
        $this->assertSame(Transaction::ORIGEM_REGRA_USUARIO, $compra->categoria_origem);
    }
}
