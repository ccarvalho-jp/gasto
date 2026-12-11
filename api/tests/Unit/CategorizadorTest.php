<?php

namespace Tests\Unit;

use App\Domain\Categorizador;
use App\Models\CategoryRule;
use App\Models\Transaction;
use PHPUnit\Framework\TestCase;

class CategorizadorTest extends TestCase
{
    /** @param array<string,mixed> $attrs */
    private function regra(array $attrs): CategoryRule
    {
        $r = new CategoryRule;
        $r->forceFill(array_merge([
            'id' => 1,
            'user_id' => null,
            'escopo' => CategoryRule::ESCOPO_PADRAO,
            'palavra_chave_normalizada' => 'mercado',
            'category_id' => 1,
            'prioridade' => 100,
            'ativa' => true,
        ], $attrs));

        return $r;
    }

    public function test_regra_do_usuario_vence_regra_padrao(): void
    {
        $padrao = $this->regra(['id' => 1, 'escopo' => CategoryRule::ESCOPO_PADRAO, 'palavra_chave_normalizada' => 'ifood', 'category_id' => 10]);
        $usuario = $this->regra(['id' => 2, 'user_id' => 5, 'escopo' => CategoryRule::ESCOPO_USUARIO, 'palavra_chave_normalizada' => 'ifood', 'category_id' => 20]);

        $d = Categorizador::categorizar('ifood pedido', [$padrao, $usuario]);

        $this->assertSame(20, $d['category_id']);
        $this->assertSame(Transaction::ORIGEM_REGRA_USUARIO, $d['origem']);
    }

    public function test_keyword_mais_longa_vence(): void
    {
        $curta = $this->regra(['id' => 1, 'palavra_chave_normalizada' => 'mercado', 'category_id' => 1]);
        $longa = $this->regra(['id' => 2, 'palavra_chave_normalizada' => 'mercado livre', 'category_id' => 2]);

        $d = Categorizador::categorizar('compra no mercado livre', [$curta, $longa]);

        $this->assertSame(2, $d['category_id']);
    }

    public function test_prioridade_e_id_desempatam(): void
    {
        $a = $this->regra(['id' => 7, 'palavra_chave_normalizada' => 'uber', 'category_id' => 1, 'prioridade' => 50]);
        $b = $this->regra(['id' => 3, 'palavra_chave_normalizada' => 'uber', 'category_id' => 2, 'prioridade' => 50]);

        $d = Categorizador::categorizar('uber trip', [$a, $b]);
        $this->assertSame(2, $d['category_id']); // menor id vence
    }

    public function test_regra_inativa_e_ignorada(): void
    {
        $inativa = $this->regra(['id' => 1, 'palavra_chave_normalizada' => 'netflix', 'category_id' => 1, 'ativa' => false]);

        $this->assertNull(Categorizador::categorizar('netflix.com', [$inativa]));
    }

    public function test_sem_correspondencia_retorna_nulo(): void
    {
        $r = $this->regra(['id' => 1, 'palavra_chave_normalizada' => 'mercado']);
        $this->assertNull(Categorizador::categorizar('debito diversos 4471', [$r]));
    }
}
