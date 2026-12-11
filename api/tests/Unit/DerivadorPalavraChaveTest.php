<?php

namespace Tests\Unit;

use App\Domain\DerivadorPalavraChave;
use PHPUnit\Framework\TestCase;

class DerivadorPalavraChaveTest extends TestCase
{
    public function test_remove_genericos_datas_e_parcelas(): void
    {
        $this->assertSame('padaria', DerivadorPalavraChave::derivar('PAGTO CARTAO PADARIA 02/12'));
    }

    public function test_remove_codigos_longos_e_numeros(): void
    {
        $this->assertSame('supermercado', DerivadorPalavraChave::derivar('COMPRA SUPERMERCADO 447123 10/10'));
    }

    public function test_descricao_so_com_ruido_retorna_vazio(): void
    {
        $this->assertSame('', DerivadorPalavraChave::derivar('PAGTO 0000 COMPRA'));
    }

    public function test_deterministico(): void
    {
        $a = DerivadorPalavraChave::derivar('DEBITO AUTOMATICO NETFLIX.COM');
        $b = DerivadorPalavraChave::derivar('DEBITO AUTOMATICO NETFLIX.COM');
        $this->assertSame($a, $b);
    }
}
