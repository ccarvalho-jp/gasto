<?php

namespace App\Models;

use Database\Factories\CategoryRuleFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CategoryRule extends Model
{
    /** @use HasFactory<CategoryRuleFactory> */
    use HasFactory;

    public const ESCOPO_PADRAO = 'padrao';

    public const ESCOPO_USUARIO = 'usuario';

    protected $fillable = [
        'user_id',
        'escopo',
        'palavra_chave',
        'palavra_chave_normalizada',
        'category_id',
        'prioridade',
        'ativa',
    ];

    protected function casts(): array
    {
        return [
            'prioridade' => 'integer',
            'ativa' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }
}
