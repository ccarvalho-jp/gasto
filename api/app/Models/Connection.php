<?php

namespace App\Models;

use Database\Factories\ConnectionFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Connection extends Model
{
    /** @use HasFactory<ConnectionFactory> */
    use HasFactory;

    public const STATUS_PENDENTE = 'pendente';

    public const STATUS_ATIVA = 'ativa';

    public const STATUS_EXPIRADA = 'expirada';

    public const STATUS_ERRO = 'erro';

    public const STATUS_REVOGADA = 'revogada';

    protected $fillable = [
        'user_id',
        'provider',
        'banco_codigo',
        'banco_nome',
        'conexao_ref',
        'status',
        'consentimento_em',
        'expira_em',
        'revogada_em',
        'ultima_sincronizacao_em',
        'erro_codigo',
        'erro_mensagem',
    ];

    protected function casts(): array
    {
        return [
            'consentimento_em' => 'datetime',
            'expira_em' => 'datetime',
            'revogada_em' => 'datetime',
            'ultima_sincronizacao_em' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function accounts(): HasMany
    {
        return $this->hasMany(Account::class);
    }

    public function revogada(): bool
    {
        return $this->status === self::STATUS_REVOGADA;
    }
}
