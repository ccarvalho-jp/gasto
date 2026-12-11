<?php

namespace Database\Factories;

use App\Models\Connection;
use App\Models\User;
use App\Providers\Bank\MockProvider;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Connection> */
class ConnectionFactory extends Factory
{
    protected $model = Connection::class;

    public function definition(): array
    {
        $banco = fake()->randomElement(array_keys(MockProvider::BANCOS));

        return [
            'user_id' => User::factory(),
            'provider' => 'mock',
            'banco_codigo' => $banco,
            'banco_nome' => MockProvider::BANCOS[$banco],
            'conexao_ref' => $banco.'#'.Str::lower((string) Str::ulid()),
            'status' => Connection::STATUS_ATIVA,
            'consentimento_em' => now(),
            'expira_em' => now()->addYear(),
        ];
    }

    public function doBanco(string $codigo, ?string $conexaoRef = null): static
    {
        return $this->state(fn () => [
            'banco_codigo' => $codigo,
            'banco_nome' => MockProvider::BANCOS[$codigo] ?? $codigo,
            'conexao_ref' => $conexaoRef ?? $codigo.'#'.Str::lower((string) Str::ulid()),
        ]);
    }

    public function revogada(): static
    {
        return $this->state(fn () => ['status' => Connection::STATUS_REVOGADA, 'revogada_em' => now()]);
    }
}
