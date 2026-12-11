<?php

namespace Tests\Unit;

use App\Domain\CalculadoraAlerta;
use PHPUnit\Framework\TestCase;

class CalculadoraAlertaTest extends TestCase
{
    public function test_fronteiras(): void
    {
        $this->assertSame('ok', CalculadoraAlerta::nivel(7999, 10000));      // 79,99%
        $this->assertSame('atencao', CalculadoraAlerta::nivel(8000, 10000));  // 80% exato
        $this->assertSame('atencao', CalculadoraAlerta::nivel(9900, 10000));  // 99%
        $this->assertSame('estourado', CalculadoraAlerta::nivel(10000, 10000)); // 100% exato
        $this->assertSame('estourado', CalculadoraAlerta::nivel(12000, 10000)); // 120%
    }

    public function test_limite_zero(): void
    {
        $this->assertSame('ok', CalculadoraAlerta::nivel(0, 0));
        $this->assertSame('estourado', CalculadoraAlerta::nivel(1, 0));
    }

    public function test_percentual_e_inteiro_truncado(): void
    {
        $this->assertSame(30, CalculadoraAlerta::percentual(30000, 100000));
        $this->assertSame(0, CalculadoraAlerta::percentual(0, 0));
        $this->assertSame(100, CalculadoraAlerta::percentual(500, 0));
    }
}
