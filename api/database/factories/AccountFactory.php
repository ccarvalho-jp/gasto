<?php

namespace Database\Factories;

use App\Models\Account;
use App\Models\Connection;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Account> */
class AccountFactory extends Factory
{
    protected $model = Account::class;

    public function definition(): array
    {
        return [
            'connection_id' => Connection::factory(),
            'id_externo' => 'mock:conta:'.Str::lower((string) Str::ulid()),
            'tipo' => 'corrente',
            'nome' => 'Conta corrente',
            'saldo_centavos' => 0,
        ];
    }
}
