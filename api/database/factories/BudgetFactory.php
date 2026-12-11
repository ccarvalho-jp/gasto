<?php

namespace Database\Factories;

use App\Models\Budget;
use App\Models\Category;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Budget> */
class BudgetFactory extends Factory
{
    protected $model = Budget::class;

    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'category_id' => Category::factory(),
            'mes' => now()->startOfMonth()->format('Y-m-d'),
            'limite_centavos' => fake()->numberBetween(10000, 500000),
        ];
    }

    public function geral(): static
    {
        return $this->state(fn () => ['category_id' => null]);
    }

    public function doMes(string $mes): static
    {
        return $this->state(fn () => ['mes' => $mes.'-01']);
    }
}
