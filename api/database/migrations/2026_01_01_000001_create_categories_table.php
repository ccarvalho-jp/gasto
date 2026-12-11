<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('categories', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 40)->unique();
            $table->string('nome', 60)->unique();
            $table->string('icone', 40);
            $table->char('cor', 7);
            // Categorias de sistema (padrão + "Outros" reservada) não são editáveis.
            $table->boolean('is_sistema')->default(false);
            $table->unsignedSmallInteger('ordem')->default(0);
            $table->timestamps();
        });

        DB::statement("ALTER TABLE categories ADD CONSTRAINT ck_categories_cor CHECK (cor REGEXP '^#[0-9A-Fa-f]{6}$')");
    }

    public function down(): void
    {
        Schema::dropIfExists('categories');
    }
};
