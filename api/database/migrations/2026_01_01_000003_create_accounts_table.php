<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('accounts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('connection_id')->constrained('connections')->restrictOnDelete();
            // Namespaced: <provider>:<conta_ref>. Único global (dedup e upsert).
            $table->string('id_externo', 191)->unique('uq_accounts_externo');
            $table->enum('tipo', ['corrente', 'poupanca']);
            $table->string('nome', 120)->nullable();
            // Snapshot do provedor; informativo (não entra no saldo disponível do mês).
            $table->bigInteger('saldo_centavos')->default(0);
            $table->timestamp('saldo_atualizado_em')->nullable();
            $table->timestamps();

            $table->index('connection_id', 'ix_accounts_connection');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('accounts');
    }
};
