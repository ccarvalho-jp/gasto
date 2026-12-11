<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    /** Categorias do sistema. `Outros` e `Receitas` são reservadas. */
    private const CATEGORIAS = [
        // slug, nome, ícone, cor, is_sistema, ordem
        ['mercado', 'Mercado', 'shopping-cart', '#4C8C6B', false, 1],
        ['delivery', 'Delivery', 'utensils', '#C4703C', false, 2],
        ['transporte', 'Transporte', 'car', '#3E6E9E', false, 3],
        ['moradia', 'Moradia', 'home', '#2F7A8A', false, 4],
        ['assinaturas', 'Assinaturas', 'repeat', '#A8577E', false, 5],
        ['saude', 'Saúde', 'heart-pulse', '#B5654A', false, 6],
        ['lazer', 'Lazer', 'ticket', '#8A7A3F', false, 7],
        ['compras', 'Compras', 'bag', '#4F5D75', false, 8],
        ['educacao', 'Educação', 'book', '#5E7A5E', false, 9],
        ['outros', 'Outros', 'circle-ellipsis', '#6B7280', true, 100],
        ['receitas', 'Receitas', 'arrow-down-circle', '#3B7A6B', true, 101],
    ];

    public function run(): void
    {
        foreach (self::CATEGORIAS as [$slug, $nome, $icone, $cor, $sistema, $ordem]) {
            Category::updateOrCreate(
                ['slug' => $slug],
                ['nome' => $nome, 'icone' => $icone, 'cor' => $cor, 'is_sistema' => $sistema, 'ordem' => $ordem],
            );
        }
    }
}
