<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    protected static ?string $senha = null;

    private const SENHA_PADRAO = 'password123';

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'nome' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'senha_hash' => static::$senha ??= Hash::make(self::SENHA_PADRAO),
            'renda_mensal_centavos' => null,
        ];
    }

    public function comRenda(int $centavos): static
    {
        return $this->state(fn () => [
            'renda_mensal_centavos' => $centavos,
            'renda_atualizada_em' => now(),
        ]);
    }

    public static function senhaPadrao(): string
    {
        return self::SENHA_PADRAO;
    }
}
