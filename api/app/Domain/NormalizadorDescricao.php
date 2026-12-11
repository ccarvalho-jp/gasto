<?php

namespace App\Domain;

use Illuminate\Support\Str;

/**
 * Normaliza descrições de transação para categorização e busca determinísticas.
 *
 * Regras: minúsculas, sem acentos, pontuação virou espaço, espaços colapsados,
 * trim, limite de 512 caracteres. Números são preservados (podem distinguir).
 */
final class NormalizadorDescricao
{
    public const LIMITE = 512;

    public static function normalizar(?string $texto): string
    {
        if ($texto === null || $texto === '') {
            return '';
        }

        $t = Str::ascii(mb_strtolower($texto));      // minúsculas + sem acento
        $t = preg_replace('/[^a-z0-9]+/', ' ', $t);  // pontuação -> espaço
        $t = trim(preg_replace('/\s+/', ' ', (string) $t));

        return mb_substr($t, 0, self::LIMITE);
    }
}
