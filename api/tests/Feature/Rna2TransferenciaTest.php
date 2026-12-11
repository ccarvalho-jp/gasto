<?php

namespace Tests\Feature;

use App\Actions\DetectarTransferencias;
use App\Models\Transaction;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\PreparaApi;
use Tests\TestCase;

class Rna2TransferenciaTest extends TestCase
{
    use PreparaApi, RefreshDatabase;

    private function sincronizar(string $token, int $conexaoId): array
    {
        return $this->withHeaders(['Authorization' => 'Bearer '.$token])
            ->postJson("/api/conexoes/{$conexaoId}/sincronizar", ['desde' => '2025-11-01'])
            ->assertOk()
            ->json();
    }

    public function test_par_transferencia_cruza_conexoes_e_e_ignorado(): void
    {
        $this->semearCatalogo();
        $this->usarProviderAncorado();
        $user = $this->usuario();
        $token = $user->createToken('t')->plainTextToken;

        $alfa = $this->conectar($user, 'alfa');
        $this->sincronizar($token, $alfa->id);

        // Com só o alfa conectado, as pontas "PIX TRANSFER ENVIADO" não têm par.
        $enviado = Transaction::where('descricao', 'PIX TRANSFER ENVIADO')->first();
        $this->assertNotNull($enviado);
        $this->assertFalse($enviado->ignorada, 'ponta única não deve ser ignorada');
        // 3 meses × 1 par de aplicação (corrente → poupança, mesma conexão).
        $this->assertSame(6, Transaction::where('ignorada', true)->count(), 'pares de aplicação dentro do alfa');

        // Conectar o beta revela a contraparte; o pareamento roda no escopo do usuário.
        $beta = $this->conectar($user, 'beta');
        $this->sincronizar($token, $beta->id);

        $enviado = $enviado->fresh();
        $recebido = Transaction::where('descricao', 'PIX TRANSFER RECEBIDO')->first();

        $this->assertTrue($enviado->ignorada);
        $this->assertSame(Transaction::MOTIVO_TRANSFERENCIA, $enviado->ignorada_motivo);
        $this->assertSame($recebido->id, $enviado->par_transferencia_id);
        $this->assertSame($enviado->id, $recebido->par_transferencia_id);
        // 3 aplicações + 3 PIX transfer = 6 pares = 12 transações ignoradas.
        $this->assertSame(12, Transaction::where('ignorada', true)->count());
    }

    public function test_transferencia_nao_entra_nos_totais(): void
    {
        $this->semearCatalogo();
        $user = $this->usuario(500000);
        $contaA = $this->conta($user, 'alfa', 'corrente');
        $contaB = $this->conta($user, 'beta', 'corrente');

        $this->transacao($user, $contaA, 'saida', 100000, '2026-01-10', 'PIX TRANSFER ENVIADO');
        $this->transacao($user, $contaB, 'entrada', 100000, '2026-01-11', 'PIX TRANSFER RECEBIDO');
        $this->transacao($user, $contaA, 'saida', 50000, '2026-01-12', 'SUPERMERCADO');

        app(DetectarTransferencias::class)->executar($user->id);

        $dashboard = $this->withHeaders($this->auth($user))
            ->getJson('/api/dashboard?mes=2026-01')
            ->assertOk()
            ->json();

        $this->assertSame(50000, $dashboard['gastos_centavos']);
        $this->assertSame(450000, $dashboard['saldo_disponivel_centavos']);
        $this->assertSame(0, $dashboard['entradas_recebidas_centavos']);
    }

    public function test_desfazer_par_de_uma_ponta_libera_as_duas(): void
    {
        $this->semearCatalogo();
        $this->usarProviderAncorado();
        $user = $this->usuario();
        $token = $user->createToken('t')->plainTextToken;

        $alfa = $this->conectar($user, 'alfa');
        $this->sincronizar($token, $alfa->id);
        $beta = $this->conectar($user, 'beta');
        $this->sincronizar($token, $beta->id);

        $enviado = Transaction::where('descricao', 'PIX TRANSFER ENVIADO')->first();
        $recebido = Transaction::where('descricao', 'PIX TRANSFER RECEBIDO')->first();

        $this->withHeaders(['Authorization' => 'Bearer '.$token])
            ->patchJson("/api/transacoes/{$enviado->id}/ignorar", ['ignorada' => false])
            ->assertOk();

        foreach ([$enviado, $recebido] as $t) {
            $this->assertFalse($t->fresh()->ignorada);
            $this->assertNull($t->fresh()->par_transferencia_id);
        }
    }

    public function test_deteccao_e_idempotente(): void
    {
        $this->semearCatalogo();
        $user = $this->usuario();
        $contaA = $this->conta($user, 'alfa');
        $contaB = $this->conta($user, 'beta');
        $this->transacao($user, $contaA, 'saida', 100000, '2026-01-10', 'PIX TRANSFER');
        $this->transacao($user, $contaB, 'entrada', 100000, '2026-01-10', 'PIX TRANSFER');

        $detectar = app(DetectarTransferencias::class);
        $this->assertSame(1, $detectar->executar($user->id));
        $this->assertSame(0, $detectar->executar($user->id));
        $this->assertSame(2, Transaction::where('ignorada', true)->count());
    }

    /** Ignorar manualmente e depois desfazer deve limpar as duas flags. */
    public function test_desfazer_ignorada_manual(): void
    {
        $this->semearCatalogo();
        $user = $this->usuario();
        $conta = $this->conta($user);
        $tx = $this->transacao($user, $conta, 'saida', 5000, '2026-01-10', 'COMPRA QUALQUER');
        $headers = $this->auth($user);

        $this->withHeaders($headers)
            ->patchJson("/api/transacoes/{$tx->id}/ignorar", ['ignorada' => true])
            ->assertOk()
            ->assertJsonPath('ignorada', true)
            ->assertJsonPath('ignorada_motivo', 'manual');

        $this->withHeaders($headers)
            ->patchJson("/api/transacoes/{$tx->id}/ignorar", ['ignorada' => false])
            ->assertOk()
            ->assertJsonPath('ignorada', false);

        $this->assertFalse($tx->fresh()->ignorada);
        $this->assertNull($tx->fresh()->ignorada_motivo);
    }
}
