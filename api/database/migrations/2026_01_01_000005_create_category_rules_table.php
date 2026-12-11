<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('category_rules', function (Blueprint $table) {
            $table->id();
            // NULL = regra padrão (sistema). Preenchido = regra do usuário.
            $table->foreignId('user_id')->nullable()->constrained('users')->restrictOnDelete();
            $table->enum('escopo', ['padrao', 'usuario']);
            $table->string('palavra_chave', 120);
            $table->string('palavra_chave_normalizada', 120);
            $table->foreignId('category_id')->constrained('categories')->restrictOnDelete();
            // Menor valor é avaliado antes, dentro do mesmo escopo.
            $table->unsignedSmallInteger('prioridade')->default(100);
            $table->boolean('ativa')->default(true);
            // COALESCE(user_id, 0): no MySQL, NULLs são distintos em UNIQUE,
            // então sem isto seria possível duplicar regras padrão (dono NULL).
            $table->unsignedBigInteger('dono_chave')->storedAs('coalesce(user_id, 0)');
            $table->timestamps();

            $table->unique(['dono_chave', 'palavra_chave_normalizada'], 'uq_rules_owner_keyword');
            $table->index(['dono_chave', 'prioridade'], 'ix_rules_owner_prioridade');
            $table->index('category_id', 'ix_rules_category');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('category_rules');
    }
};
