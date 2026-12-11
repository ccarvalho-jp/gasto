<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\CategoryRule;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            CategorySeeder::class,
            CategoryRuleSeeder::class,
        ]);

        // Catálogo base pronto. Para o demo completo:
        //   php artisan db:seed --class=DemoSeeder
    }

    /** @return array<string,int> slug => id (atalho para seeders/testes) */
    public static function categorias(): array
    {
        return Category::query()->pluck('id', 'slug')->all();
    }

    public static function regrasPadrao(): int
    {
        return CategoryRule::whereNull('user_id')->count();
    }
}
