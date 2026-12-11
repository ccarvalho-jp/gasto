<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('nome', 120);
            $table->string('email', 254)->unique();
            // Nunca a senha em claro; hash bcrypt/argon2id.
            $table->string('senha_hash');
            // NULL = renda ainda não informada (≠ 0, que é renda válida).
            $table->unsignedBigInteger('renda_mensal_centavos')->nullable();
            $table->timestamp('renda_atualizada_em')->nullable();
            $table->timestamps();
        });

        DB::statement('ALTER TABLE users ADD CONSTRAINT ck_users_renda_nao_negativa CHECK (renda_mensal_centavos IS NULL OR renda_mensal_centavos >= 0)');

        // Tabelas auxiliares do framework (recuperação de senha / sessão de sessão web).
        Schema::create('password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });

        Schema::create('sessions', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->foreignId('user_id')->nullable()->index();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->longText('payload');
            $table->integer('last_activity')->index();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sessions');
        Schema::dropIfExists('password_reset_tokens');
        Schema::dropIfExists('users');
    }
};
