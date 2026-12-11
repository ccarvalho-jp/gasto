<?php

namespace App\Models;

use Database\Factories\TransactionFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Transaction extends Model
{
    /** @use HasFactory<TransactionFactory> */
    use HasFactory;

    public const TIPO_ENTRADA = 'entrada';

    public const TIPO_SAIDA = 'saida';

    public const ORIGEM_USUARIO = 'usuario';

    public const ORIGEM_REGRA_USUARIO = 'regra_usuario';

    public const ORIGEM_REGRA_PADRAO = 'regra_padrao';

    public const ORIGEM_NAO_CATEGORIZADA = 'nao_categorizada';

    public const MOTIVO_TRANSFERENCIA = 'transferencia_propria';

    public const MOTIVO_MANUAL = 'manual';

    protected $fillable = [
        'account_id',
        'user_id',
        'id_externo',
        'data',
        'descricao',
        'descricao_normalizada',
        'valor_centavos',
        'tipo',
        'category_id',
        'categoria_origem',
        'ignorada',
        'ignorada_motivo',
        'par_transferencia_id',
    ];

    protected function casts(): array
    {
        return [
            'data' => 'date',
            'valor_centavos' => 'integer',
            'ignorada' => 'boolean',
        ];
    }

    public function account(): BelongsTo
    {
        return $this->belongsTo(Account::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function par(): BelongsTo
    {
        return $this->belongsTo(self::class, 'par_transferencia_id');
    }

    /** Fonte da verdade dos totais: nunca inclui transações ignoradas (RN2). */
    public function scopeContavel(Builder $query): Builder
    {
        return $query->where('ignorada', false);
    }

    public function scopeDoMes(Builder $query, \DateTimeInterface $mes): Builder
    {
        $inicio = $mes->format('Y-m-01');
        $fim = (clone $mes)->modify('first day of next month')->format('Y-m-01');

        return $query->where('data', '>=', $inicio)->where('data', '<', $fim);
    }
}
