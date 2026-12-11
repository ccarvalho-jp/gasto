<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_cadastro_retorna_usuario_e_token(): void
    {
        $resposta = $this->postJson('/api/register', [
            'nome' => 'Ana Silva',
            'email' => 'ana@example.com',
            'senha' => 'segredo123',
            'senha_confirmation' => 'segredo123',
        ]);

        $resposta->assertCreated()
            ->assertJsonPath('user.email', 'ana@example.com')
            ->assertJsonPath('user.renda_informada', false)
            ->assertJsonStructure(['user' => ['id', 'nome', 'email'], 'token']);

        $this->assertDatabaseCount('users', 1);
        $this->assertStringNotContainsString('senha', $resposta->getContent());
    }

    public function test_email_duplicado_falha(): void
    {
        User::factory()->create(['email' => 'ana@example.com']);

        $this->postJson('/api/register', [
            'nome' => 'Outra',
            'email' => 'ana@example.com',
            'senha' => 'segredo123',
            'senha_confirmation' => 'segredo123',
        ])->assertStatus(422)->assertJsonPath('error.code', 'VALIDACAO');
    }

    public function test_login_e_me(): void
    {
        User::factory()->create([
            'email' => 'ana@example.com',
            'senha_hash' => Hash::make('segredo123'),
        ]);

        $login = $this->postJson('/api/login', [
            'email' => 'ana@example.com',
            'senha' => 'segredo123',
        ])->assertOk()->json();

        $this->withHeaders(['Authorization' => 'Bearer '.$login['token']])
            ->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('email', 'ana@example.com');
    }

    public function test_login_com_senha_errada_falha(): void
    {
        User::factory()->create(['email' => 'ana@example.com']);

        $this->postJson('/api/login', ['email' => 'ana@example.com', 'senha' => 'errada'])
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'VALIDACAO');
    }

    public function test_rota_protegida_sem_token_retorna_401(): void
    {
        $this->getJson('/api/me')
            ->assertStatus(401)
            ->assertJsonPath('error.code', 'NAO_AUTENTICADO');
    }

    public function test_logout_invalida_token(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('t')->plainTextToken;
        $headers = ['Authorization' => 'Bearer '.$token];

        $this->withHeaders($headers)->postJson('/api/logout')->assertNoContent();
        $this->assertDatabaseCount('personal_access_tokens', 0);
        $this->app['auth']->forgetGuards();
        $this->withHeaders($headers)->getJson('/api/me')->assertStatus(401);
    }
}
