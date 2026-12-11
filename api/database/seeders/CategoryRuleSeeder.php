<?php

namespace Database\Seeders;

use App\Domain\NormalizadorDescricao;
use App\Models\Category;
use App\Models\CategoryRule;
use Illuminate\Database\Seeder;

/**
 * Regras padrão (escopo sistema). A ordem aqui não importa: o motor decide por
 * escopo, tamanho da keyword, prioridade e id.
 */
class CategoryRuleSeeder extends Seeder
{
    /** @var array<string, list<string>> slug da categoria => palavras-chave */
    private const REGRAS = [
        'mercado' => ['supermercado', 'mercado', 'mercearia', 'hortifruti', 'acougue', 'padaria', 'atacadao'],
        'delivery' => ['ifood', 'restaurante', 'lanchonete', 'pizzaria', 'burger', 'delivery', 'rappi'],
        'transporte' => ['uber', '99app', 'posto', 'combustivel', 'gasolina', 'metro', 'onibus', 'estacionamento', 'pedagio'],
        'moradia' => ['enel', 'vivo', 'claro', 'tim', 'sabesp', 'comgas', 'internet', 'energia', 'aluguel', 'condominio'],
        'assinaturas' => ['netflix', 'spotify', 'amazon prime', 'disney', 'globoplay', 'deezer', 'assinatura', 'icloud'],
        'saude' => ['drogaria', 'farmacia', 'drogasil', 'clinica', 'laboratorio', 'medico', 'dentista'],
        'lazer' => ['cinemark', 'cinema', 'uci', 'show', 'ingresso', 'steam', 'playstation', 'bar'],
        'compras' => ['amazon', 'mercado livre', 'magazine', 'meli', 'shopee', 'renner', 'riachuelo', 'casas bahia'],
        'educacao' => ['udemy', 'curso', 'faculdade', 'escola', 'alura', 'livraria'],
    ];

    public function run(): void
    {
        foreach (self::REGRAS as $slug => $palavras) {
            $categoria = Category::where('slug', $slug)->first();
            if ($categoria === null) {
                continue;
            }

            foreach ($palavras as $palavra) {
                CategoryRule::updateOrCreate(
                    [
                        'user_id' => null,
                        'palavra_chave_normalizada' => NormalizadorDescricao::normalizar($palavra),
                    ],
                    [
                        'escopo' => CategoryRule::ESCOPO_PADRAO,
                        'palavra_chave' => $palavra,
                        'category_id' => $categoria->id,
                        'prioridade' => 100,
                        'ativa' => true,
                    ],
                );
            }
        }
    }
}
