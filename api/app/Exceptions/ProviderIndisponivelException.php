<?php

namespace App\Exceptions;

use RuntimeException;

/** Provedor de dados fora do ar / timeout / 5xx. */
class ProviderIndisponivelException extends RuntimeException {}
