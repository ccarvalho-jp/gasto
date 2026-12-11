<?php

namespace Database\Factories;

use App\Domain\NormalizadorDescricao;
use App\Models\Account;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Transaction> */
class TransactionFactory extends Factory
{
    protected $model = Transaction::class;

    public function definition(): array
    {
        $descricao = strtoupper(fake()->word().' '.fake()->word());

        return [
            'account_id' => Account::factory(),
            'user_id' => fn (array $attrs) => Account::find($attrs['account_id'])?->connection?->user_id
                ?? User::factory()->create()->id,
            'id_externo' => 'mock:tx:'.Str::lower((string) Str::ulid()),
            'data' => now()->startOfMonth()->addDays(fake()->numberBetween(0, 20))->format('Y-m-d'),
            'descricao' => $descricao,
            'descricao_normalizada' => NormalizadorDescricao::normalizar($descricao),
            'valor_centavos' => fake()->numberBetween(500, 50000),
            'tipo' => Transaction::TIPO_SAIDA,
            'categoria_origem' => Transaction::ORIGEM_NAO_CATEGORIZADA,
            'ignorada' => false,
        ];
    }

    public function entrada(): static
    {
        return $this->state(fn () => ['tipo' => Transaction::TIPO_ENTRADA]);
    }

    public function saida(): static
    {
        return $this->state(fn () => ['tipo' => Transaction::TIPO_SAIDA]);
    }

    public function naData(string $data): static
    {
        return $this->state(fn () => ['data' => $data]);
    }

    public function descricao(string $descricao): static
    {
        return $this->state(fn () => [
            'descricao' => $descricao,
            'descricao_normalizada' => NormalizadorDescricao::normalizar($descricao),
        ]);
    }
}
