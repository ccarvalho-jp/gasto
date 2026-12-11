<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('connections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->restrictOnDelete();
            $table->enum('provider', ['mock', 'pluggy'])->default('mock');
            $table->string('banco_codigo', 64);
            $table->string('banco_nome', 120);
            // Item/consentimento no provedor (mock: gerado; pluggy: itemId).
            $table->string('conexao_ref', 191)->nullable();
            $table->enum('status', ['pendente', 'ativa', 'expirada', 'erro', 'revogada'])
                ->default('pendente');
            $table->timestamp('consentimento_em')->nullable();
            $table->timestamp('expira_em')->nullable();
            $table->timestamp('revogada_em')->nullable();
            $table->timestamp('ultima_sincronizacao_em')->nullable();
            $table->string('erro_codigo', 40)->nullable();
            $table->string('erro_mensagem', 255)->nullable();
            $table->timestamps();

            $table->unique(['provider', 'conexao_ref'], 'uq_connections_provider_ref');
            $table->index(['user_id', 'status'], 'ix_connections_user_status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('connections');
    }
};
