<?php

namespace Database\Factories;

use App\Models\Category;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Category> */
class CategoryFactory extends Factory
{
    protected $model = Category::class;

    public function definition(): array
    {
        $nome = ucfirst(fake()->unique()->word());

        return [
            'slug' => Str::slug($nome),
            'nome' => $nome,
            'icone' => 'tag',
            'cor' => '#3B7A6B',
            'is_sistema' => false,
            'ordem' => 0,
        ];
    }

    public function sistema(): static
    {
        return $this->state(fn () => ['is_sistema' => true]);
    }
}
