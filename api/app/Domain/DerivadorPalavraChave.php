<?php

namespace App\Domain;

/**
 * Deriva uma palavra-chave de uma descrição (RN4), removendo ruído:
 * números, datas, códigos longos, parcelas e termos genéricos.
 * Determinística: mesma entrada → mesma saída.
 */
final class DerivadorPalavraChave
{
    /** Termos que não ajudam a identificar o estabelecimento. */
    private const GENERICOS = [
        'pagto', 'pagamento', 'compra', 'debito', 'credito', 'cartao',
        'pix', 'ted', 'doc', 'transferencia', 'parcela', 'parcelado',
        'br', 'ltda', 'me', 'sa', 'eireli', 'brasil',
    ];

    public static function derivar(string $descricao): string
    {
        $normalizada = NormalizadorDescricao::normalizar($descricao);

        if ($normalizada === '') {
            return '';
        }

        $tokens = explode(' ', $normalizada);

        $uteis = array_values(array_filter($tokens, function (string $token): bool {
            if (mb_strlen($token) < 3) {
                return false;
            }
            if (ctype_digit($token)) {         // números puros
                return false;
            }
            if (preg_match('/^\d{2,}\/\d{2,}/', $token)) { // DD/MM, MM/DD
                return false;
            }
            if (preg_match('/^\d{6,}$/', $token)) {        // códigos longos
                return false;
            }

            return ! in_array($token, self::GENERICOS, true);
        }));

        if ($uteis === []) {
            return '';
        }

        usort($uteis, fn (string $a, string $b) => mb_strlen($b) <=> mb_strlen($a));

        // Maior token; se houver dois ≥3, usa os dois maiores ligados por espaço.
        if (count($uteis) >= 2) {
            return $uteis[0].' '.$uteis[1];
        }

        return $uteis[0];
    }
}
