<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('budgets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->restrictOnDelete();
            // NULL = orçamento geral (teto total do mês).
            $table->foreignId('category_id')->nullable()->constrained('categories')->restrictOnDelete();
            // Competência: sempre o primeiro dia do mês.
            $table->date('mes');
            $table->unsignedBigInteger('limite_centavos');
            // COALESCE(category_id, 0): garante no máximo um orçamento geral
            // por mês (NULL seria distinto em UNIQUE no MySQL).
            $table->unsignedBigInteger('categoria_chave')->storedAs('coalesce(category_id, 0)');
            $table->timestamps();

            $table->unique(['user_id', 'mes', 'categoria_chave'], 'uq_budgets_user_mes_cat');
            $table->index(['user_id', 'mes'], 'ix_budgets_user_mes');
        });

        DB::statement('ALTER TABLE budgets ADD CONSTRAINT ck_budgets_limite_nao_negativo CHECK (limite_centavos >= 0)');
        DB::statement('ALTER TABLE budgets ADD CONSTRAINT ck_budgets_mes_primeiro_dia CHECK (DAY(mes) = 1)');
    }

    public function down(): void
    {
        Schema::dropIfExists('budgets');
    }
};
