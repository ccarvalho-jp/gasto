<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('account_id')->constrained('accounts')->restrictOnDelete();
            // Desnormalizado (tenant) para consultas por usuário/data sem join.
            $table->foreignId('user_id')->constrained('users')->restrictOnDelete();
            $table->string('id_externo', 191)->unique('uq_tx_externo');
            // Extrato é por data (sem hora): evita bug de virada de mês por timezone.
            $table->date('data');
            $table->string('descricao', 512);
            $table->string('descricao_normalizada', 512);
            // Sempre positivo; o sinal vem de `tipo`.
            $table->unsignedBigInteger('valor_centavos');
            $table->enum('tipo', ['entrada', 'saida']);
            $table->foreignId('category_id')->nullable()->constrained('categories')->restrictOnDelete();
            $table->enum('categoria_origem', ['usuario', 'regra_usuario', 'regra_padrao', 'nao_categorizada'])
                ->default('nao_categorizada');
            $table->boolean('ignorada')->default(false);
            $table->enum('ignorada_motivo', ['transferencia_propria', 'manual'])->nullable();
            // Par 1:1 de transferência própria (RN2), reversível.
            $table->unsignedBigInteger('par_transferencia_id')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'data'], 'ix_tx_user_date');
            $table->index(['account_id', 'data'], 'ix_tx_account_date');
            $table->index(['category_id', 'data'], 'ix_tx_category_date');
            $table->index(['user_id', 'tipo', 'ignorada', 'data'], 'ix_tx_user_tipo_ignorada');
            $table->unique('par_transferencia_id', 'uq_tx_par');
            $table->index('descricao_normalizada', 'ix_tx_desc_norm');
        });

        DB::statement('ALTER TABLE transactions ADD CONSTRAINT ck_tx_valor_positivo CHECK (valor_centavos > 0)');
        DB::statement('ALTER TABLE transactions ADD CONSTRAINT ck_tx_ignorada_motivo CHECK ((ignorada = 0 AND ignorada_motivo IS NULL) OR (ignorada = 1 AND ignorada_motivo IS NOT NULL))');

        // FK auto-referente para o par de transferência.
        DB::statement('ALTER TABLE transactions ADD CONSTRAINT fk_tx_par FOREIGN KEY (par_transferencia_id) REFERENCES transactions(id) ON DELETE SET NULL');
    }

    public function down(): void
    {
        Schema::dropIfExists('transactions');
    }
};
