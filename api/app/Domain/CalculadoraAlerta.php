<?php

namespace App\Domain;

/**
 * Alertas de orçamento (RN6). Comparação inteira, sem arredondar antes:
 * atingir 80% é inclusivo (exatamente 80% -> atenção; exatamente 100% -> estourado).
 */
final class CalculadoraAlerta
{
    public const OK = 'ok';

    public const ATENCAO = 'atencao';

    public const ESTOURADO = 'estourado';

    public static function nivel(int $gastoCentavos, int $limiteCentavos): string
    {
        if ($limiteCentavos <= 0) {
            return $gastoCentavos > 0 ? self::ESTOURADO : self::OK;
        }

        if ($gastoCentavos * 100 >= $limiteCentavos * 100) {
            return self::ESTOURADO;
        }

        if ($gastoCentavos * 100 >= $limiteCentavos * 80) {
            return self::ATENCAO;
        }

        return self::OK;
    }

    /**
     * Percentual inteiro truncado para exibição. Limite 0 com gasto > 0 vira 100
     * (100%+), nunca divisão por zero.
     */
    public static function percentual(int $gastoCentavos, int $limiteCentavos): int
    {
        if ($limiteCentavos <= 0) {
            return $gastoCentavos > 0 ? 100 : 0;
        }

        return intdiv($gastoCentavos * 100, $limiteCentavos);
    }
}
