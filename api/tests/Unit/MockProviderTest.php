<?php

namespace Tests\Unit;

use App\Contracts\Bank\DTO\ConexaoRef;
use App\Providers\Bank\MockProvider;
use Tests\TestCase;

class MockProviderTest extends TestCase
{
    private function provider(string $ancora = '2026-01-01'): MockProvider
    {
        return new MockProvider(new \DateTimeImmutable($ancora));
    }

    public function test_catalogo_tem_tres_bancos(): void
    {
        $bancos = $this->provider()->listarBancos();
        $this->assertCount(3, $bancos);
        $this->assertSame(['alfa', 'beta', 'gama'], array_map(fn ($b) => $b->codigo, $bancos));
    }

    public function test_listar_contas_por_banco(): void
    {
        $ref = new ConexaoRef('mock', 'alfa#x', 1);
        $contas = $this->provider()->listarContas($ref);
        $this->assertCount(2, $contas);
        $this->assertSame('mock-conta-alfa-corrente', $contas[0]->idExterno);
    }

    public function test_determinismo_mesma_ancora_mesmo_lote(): void
    {
        $ref = new ConexaoRef('mock', 'alfa#x', 1);
        $desde = new \DateTimeImmutable('2025-11-01');

        $a = $this->provider()->listarTransacoes($ref, $desde);
        $b = $this->provider()->listarTransacoes($ref, $desde);

        $this->assertSame(
            array_map(fn ($t) => $t->idExterno, $a),
            array_map(fn ($t) => $t->idExterno, $b),
        );
        $this->assertSame(
            array_map(fn ($t) => $t->valorCentavos, $a),
            array_map(fn ($t) => $t->valorCentavos, $b),
        );
    }

    public function test_ids_sao_unicos(): void
    {
        $ref = new ConexaoRef('mock', 'alfa#x', 1);
        $ids = array_map(fn ($t) => $t->idExterno, $this->provider()->listarTransacoes($ref, new \DateTimeImmutable('2025-11-01')));

        $this->assertSame(count($ids), count(array_unique($ids)));
    }

    public function test_contem_salario_e_par_de_transferencia(): void
    {
        $ref = new ConexaoRef('mock', 'alfa#x', 1);
        $txs = $this->provider()->listarTransacoes($ref, new \DateTimeImmutable('2026-01-01'));

        $salario = array_filter($txs, fn ($t) => str_contains($t->descricao, 'SALARIO'));
        $this->assertNotEmpty($salario);
        $this->assertSame('entrada', array_values($salario)[0]->tipo);

        $saida = array_values(array_filter($txs, fn ($t) => $t->tipo === 'saida' && $t->valorCentavos === 50000 && str_contains($t->descricao, 'TRANSFER')));
        $this->assertNotEmpty($saida);
    }

    public function test_desde_filtra_meses_antigos(): void
    {
        $ref = new ConexaoRef('mock', 'alfa#x', 1);
        $todos = $this->provider()->listarTransacoes($ref, new \DateTimeImmutable('2025-11-01'));
        $recentes = $this->provider()->listarTransacoes($ref, new \DateTimeImmutable('2026-01-01'));

        $this->assertLessThan(count($todos), count($recentes));
        foreach ($recentes as $t) {
            $this->assertGreaterThanOrEqual('2026-01-01', $t->data);
        }
    }

    /**
     * Regressão: o id externo NÃO pode depender da janela (`desde`). Um contador
     * por chamada quebrava a deduplicação (RN1) quando a janela mudava.
     */
    public function test_id_externo_independe_da_janela(): void
    {
        $ref = new ConexaoRef('mock', 'alfa#x', 1);

        $larga = $this->provider()->listarTransacoes($ref, new \DateTimeImmutable('2025-12-01'));
        $estreita = $this->provider()->listarTransacoes($ref, new \DateTimeImmutable('2026-01-01'));

        $ids = [];
        foreach ($larga as $t) {
            $ids[$t->data.'|'.$t->contaIdExterno.'|'.$t->descricao] = $t->idExterno;
        }

        $this->assertNotEmpty($estreita);
        foreach ($estreita as $t) {
            $chave = $t->data.'|'.$t->contaIdExterno.'|'.$t->descricao;
            $this->assertSame($ids[$chave], $t->idExterno, "id de {$chave} mudou com a janela");
        }
    }
}
