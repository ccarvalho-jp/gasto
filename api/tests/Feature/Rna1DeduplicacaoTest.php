<?php

namespace Tests\Feature;

use App\Models\Transaction;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\PreparaApi;
use Tests\TestCase;

class Rna1DeduplicacaoTest extends TestCase
{
    use PreparaApi, RefreshDatabase;

    private function sincronizar(string $token, int $conexaoId, string $desde = '2025-11-01'): array
    {
        return $this->withHeaders(['Authorization' => 'Bearer '.$token])
            ->postJson("/api/conexoes/{$conexaoId}/sincronizar", ['desde' => $desde])
            ->assertOk()
            ->json();
    }

    public function test_sincronizar_duas_vezes_nao_cria_duplicatas(): void
    {
        $this->semearCatalogo();
        $this->usarProviderAncorado();
        $user = $this->usuario();
        $conexao = $this->conectar($user, 'alfa');
        $token = $user->createToken('t')->plainTextToken;

        $r1 = $this->sincronizar($token, $conexao->id);
        $total1 = Transaction::count();

        $r2 = $this->sincronizar($token, $conexao->id);
        $total2 = Transaction::count();

        $this->assertGreaterThan(0, $r1['novas']);
        $this->assertSame(0, $r2['novas']);
        $this->assertSame($r1['novas'], $r2['duplicadas']);
        $this->assertSame($total1, $total2);
    }

    public function test_resumo_fecha_recebidas_igual_novas_mais_duplicadas_mais_erros(): void
    {
        $this->semearCatalogo();
        $this->usarProviderAncorado();
        $user = $this->usuario();
        $conexao = $this->conectar($user, 'alfa');
        $token = $user->createToken('t')->plainTextToken;

        $r = $this->sincronizar($token, $conexao->id);

        $this->assertSame($r['recebidas'], $r['novas'] + $r['duplicadas'] + $r['erros']);
    }

    public function test_mesmo_conteudo_com_id_diferente_e_mantido(): void
    {
        $this->semearCatalogo();
        $user = $this->usuario();
        $conta = $this->conta($user);

        $this->transacao($user, $conta, 'saida', 5000, '2026-01-10', 'SUPERMERCADO X');
        $this->transacao($user, $conta, 'saida', 5000, '2026-01-10', 'SUPERMERCADO X');

        $this->assertSame(2, Transaction::where('user_id', $user->id)->count());
    }

    public function test_reimportacao_nao_sobrescreve_correcao_manual(): void
    {
        $this->semearCatalogo();
        $this->usarProviderAncorado();
        $user = $this->usuario();
        $conexao = $this->conectar($user, 'alfa');
        $token = $user->createToken('t')->plainTextToken;

        $this->sincronizar($token, $conexao->id);

        $transacao = Transaction::where('user_id', $user->id)->where('tipo', 'saida')->first();
        $lazer = $this->categoria('lazer');

        $this->withHeaders(['Authorization' => 'Bearer '.$token])
            ->patchJson("/api/transacoes/{$transacao->id}/categoria", ['categoria_id' => $lazer])
            ->assertOk()
            ->assertJsonPath('categoria_origem', 'usuario');

        $this->sincronizar($token, $conexao->id);

        $this->assertSame($lazer, $transacao->fresh()->category_id);
        $this->assertSame(Transaction::ORIGEM_USUARIO, $transacao->fresh()->categoria_origem);
    }

    /**
     * Regressão (RN1): mudar a janela de sincronização não pode perder nem
     * reimportar transações — o id externo tem de ser estável.
     */
    public function test_mudar_a_janela_nao_perde_transacoes(): void
    {
        $this->semearCatalogo();
        $this->usarProviderAncorado();
        $user = $this->usuario();
        $conexao = $this->conectar($user, 'alfa');
        $token = $user->createToken('t')->plainTextToken;

        $this->sincronizar($token, $conexao->id, '2025-12-01'); // dez + jan
        $totalAmplo = Transaction::count();

        $r = $this->sincronizar($token, $conexao->id, '2026-01-01'); // só jan
        $this->assertSame(0, $r['novas']);
        $this->assertSame($totalAmplo, Transaction::count());

        // A janela completa ainda traz o mês que faltava (nov), sem duplicar.
        $this->sincronizar($token, $conexao->id, '2025-11-01');
        $this->assertGreaterThan($totalAmplo, Transaction::count());
    }
}
