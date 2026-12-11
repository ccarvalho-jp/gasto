<?php

namespace Tests\Unit;

use App\Domain\NormalizadorDescricao;
use PHPUnit\Framework\TestCase;

class NormalizadorDescricaoTest extends TestCase
{
    public function test_remove_acentos_e_minusculiza(): void
    {
        $this->assertSame('acao padaria sao joao', NormalizadorDescricao::normalizar('AÇÃO Padaria São João'));
    }

    public function test_colapsa_espacos_e_pontuacao(): void
    {
        $this->assertSame('pagto ifood pedido', NormalizadorDescricao::normalizar('PAGTO   *IFOOD//PEDIDO'));
    }

    public function test_preserva_numeros(): void
    {
        $this->assertSame('debito diversos 4471', NormalizadorDescricao::normalizar('DEBITO DIVERSOS 4471'));
    }

    public function test_nulo_e_vazio_viram_string_vazia(): void
    {
        $this->assertSame('', NormalizadorDescricao::normalizar(null));
        $this->assertSame('', NormalizadorDescricao::normalizar('   '));
    }

    public function test_limita_a_512_caracteres(): void
    {
        $resultado = NormalizadorDescricao::normalizar(str_repeat('palavra ', 100));
        $this->assertLessThanOrEqual(512, mb_strlen($resultado));
    }
}
