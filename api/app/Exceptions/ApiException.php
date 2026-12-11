<?php

namespace App\Exceptions;

use RuntimeException;

/**
 * Erro de negócio/protocolo da API com código estável. O handler central
 * traduz para o envelope {error:{code,message,details}} com o status dado.
 */
class ApiException extends RuntimeException
{
    /**
     * @param  array<string,mixed>  $detalhes
     */
    public function __construct(
        public readonly string $codigo,
        string $mensagem,
        public readonly int $status = 422,
        public readonly array $detalhes = [],
    ) {
        parent::__construct($mensagem);
    }

    /** @return array<string,mixed> */
    public function paraResposta(): array
    {
        return [
            'error' => [
                'code' => $this->codigo,
                'message' => $this->getMessage(),
                'details' => $this->detalhes,
            ],
        ];
    }
}
