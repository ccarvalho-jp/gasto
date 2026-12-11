<?php

namespace Database\Factories;

use App\Domain\NormalizadorDescricao;
use App\Models\Category;
use App\Models\CategoryRule;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<CategoryRule> */
class CategoryRuleFactory extends Factory
{
    protected $model = CategoryRule::class;

    public function definition(): array
    {
        $palavra = fake()->unique()->word();

        return [
            'user_id' => null,
            'escopo' => CategoryRule::ESCOPO_PADRAO,
            'palavra_chave' => $palavra,
            'palavra_chave_normalizada' => NormalizadorDescricao::normalizar($palavra),
            'category_id' => Category::factory(),
            'prioridade' => 100,
            'ativa' => true,
        ];
    }

    public function doUsuario(int $userId): static
    {
        return $this->state(fn () => [
            'user_id' => $userId,
            'escopo' => CategoryRule::ESCOPO_USUARIO,
            'prioridade' => 50,
        ]);
    }

    public function keyword(string $palavra): static
    {
        return $this->state(fn () => [
            'palavra_chave' => $palavra,
            'palavra_chave_normalizada' => NormalizadorDescricao::normalizar($palavra),
        ]);
    }

    public function inativa(): static
    {
        return $this->state(fn () => ['ativa' => false]);
    }
}
