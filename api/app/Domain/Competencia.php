<?php

namespace App\Domain;

use Carbon\CarbonImmutable;

/**
 * Competência mensal (RN5/RN7): o "mês" é o mês-calendário no fuso da aplicação.
 * Aceita `YYYY-MM` ou `Y-m-d` e normaliza para o primeiro dia.
 */
final class Competencia
{
    public static function atual(): CarbonImmutable
    {
        return CarbonImmutable::now(config('app.timezone'))->startOfMonth();
    }

    /** Aceita `YYYY-MM`, `YYYY-MM-DD`; devolve o 1º dia ou null se inválido. */
    public static function deString(?string $mes): ?CarbonImmutable
    {
        if ($mes === null || trim($mes) === '') {
            return self::atual();
        }

        $mes = trim($mes);

        try {
            if (preg_match('/^\d{4}-\d{2}$/', $mes)) {
                // Carbon rola mês 13 para o ano seguinte; validar o formato de volta.
                $data = CarbonImmutable::createFromFormat('!Y-m', $mes, config('app.timezone'));
                if ($data === false || $data->format('Y-m') !== $mes) {
                    return null;
                }
            } elseif (preg_match('/^\d{4}-\d{2}-\d{2}$/', $mes)) {
                $data = CarbonImmutable::createFromFormat('!Y-m-d', $mes, config('app.timezone'));
                if ($data === false || $data->format('Y-m-d') !== $mes) {
                    return null;
                }
            } else {
                return null;
            }
        } catch (\Throwable) {
            return null;
        }

        if ($data === false) {
            return null;
        }

        return $data->startOfMonth();
    }

    public static function chave(CarbonImmutable $mes): string
    {
        return $mes->format('Y-m');
    }
}
