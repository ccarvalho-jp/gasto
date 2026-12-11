<?php

namespace App\Http\Concerns;

use App\Exceptions\ApiException;
use Illuminate\Http\Request;

/**
 * Dinheiro só entra como inteiro de centavos. Qualquer campo `*_centavos` que
 * chegue como decimal, booleano ou texto não numérico é rejeitado com 422 —
 * evita float silencioso no domínio.
 */
trait ValidaCentavos
{
    protected function centavos(Request $request, string $campo): ?int
    {
        if (! $request->has($campo)) {
            return null;
        }

        $valor = $request->input($campo);

        if ($valor === null || $valor === '') {
            return null;
        }

        if (is_bool($valor) || is_array($valor) || is_float($valor)) {
            throw new ApiException('VALOR_MONETARIO_INVALIDO', 'Valores monetários devem ser inteiros em centavos.', 422);
        }

        if (is_string($valor) && ! preg_match('/^-?\d+$/', trim($valor))) {
            throw new ApiException('VALOR_MONETARIO_INVALIDO', 'Valores monetários devem ser inteiros em centavos.', 422);
        }

        $inteiro = (int) $valor;

        if ($inteiro < 0) {
            throw new ApiException('VALOR_MONETARIO_INVALIDO', 'Valores monetários não podem ser negativos.', 422);
        }

        return $inteiro;
    }
}
