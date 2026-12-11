<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory;

    protected $fillable = [
        'nome',
        'email',
        'senha_hash',
        'renda_mensal_centavos',
        'renda_atualizada_em',
    ];

    protected $hidden = [
        'senha_hash',
    ];

    protected function casts(): array
    {
        return [
            'renda_mensal_centavos' => 'integer',
            'renda_atualizada_em' => 'datetime',
        ];
    }

    /** A senha nunca fica em claro; a coluna segue o nome do domínio. */
    public function getAuthPassword(): string
    {
        return $this->senha_hash;
    }

    public function getAuthPasswordName(): string
    {
        return 'senha_hash';
    }

    public function rendaInformada(): bool
    {
        return $this->renda_mensal_centavos !== null;
    }

    public function connections(): HasMany
    {
        return $this->hasMany(Connection::class);
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }

    public function rules(): HasMany
    {
        return $this->hasMany(CategoryRule::class);
    }

    public function budgets(): HasMany
    {
        return $this->hasMany(Budget::class);
    }
}
