<?php

namespace App\Exceptions;

use RuntimeException;

/** Não foi possível derivar uma palavra-chave; o usuário precisa informar uma. */
class PalavraChaveObrigatoriaException extends RuntimeException {}
