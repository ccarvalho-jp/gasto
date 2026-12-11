<?php

namespace Tests\Concerns;

use App\Contracts\Bank\BankProvider;
use App\Domain\NormalizadorDescricao;
use App\Models\Account;
use App\Models\Category;
use App\Models\Connection;
use App\Models\Transaction;
use App\Models\User;
use App\Providers\Bank\MockProvider;
use Database\Seeders\CategoryRuleSeeder;
use Database\Seeders\CategorySeeder;
use Illuminate\Support\Carbon;

trait PreparaApi
{
    protected function semearCatalogo(): void
    {
        $this->seed(CategorySeeder::class);
        $this->seed(CategoryRuleSeeder::class);
    }

    protected function usuario(?int $renda = null): User
    {
        return User::factory()->create(
            $renda === null ? [] : ['renda_mensal_centavos' => $renda]
        );
    }

    /** @return array<string,string> cabeçalhos com Bearer token */
    protected function auth(User $user): array
    {
        // O guard do Sanctum cacheia o usuário resolvido entre requisições no
        // mesmo teste; limpar garante que cada requisição use o token enviado.
        $this->app['auth']->forgetGuards();

        return ['Authorization' => 'Bearer '.$user->createToken('teste')->plainTextToken];
    }

    /** Fixa o MockProvider numa data-âncora determinística. */
    protected function usarProviderAncorado(string $ancora = '2026-01-01'): void
    {
        $this->app->bind(BankProvider::class, fn () => new MockProvider(new \DateTimeImmutable($ancora)));
    }

    protected function conectar(User $user, string $banco = 'alfa', ?string $ref = null): Connection
    {
        return Connection::factory()->doBanco($banco, $ref ?? $banco.'#'.uniqid())->create([
            'user_id' => $user->id,
        ]);
    }

    protected function conta(User $user, string $banco = 'alfa', string $tipo = 'corrente', int $saldo = 0): Account
    {
        $conexao = $this->conectar($user, $banco);

        return Account::create([
            'connection_id' => $conexao->id,
            'id_externo' => "mock:{$banco}:{$tipo}:".uniqid(),
            'tipo' => $tipo,
            'nome' => ucfirst($tipo),
            'saldo_centavos' => $saldo,
        ]);
    }

    protected function transacao(
        User $user,
        Account $conta,
        string $tipo,
        int $valorCentavos,
        string $data,
        string $descricao = 'COMPRA TESTE',
        ?int $categoriaId = null,
        string $origem = Transaction::ORIGEM_REGRA_PADRAO,
    ): Transaction {
        return Transaction::create([
            'account_id' => $conta->id,
            'user_id' => $user->id,
            'id_externo' => 'teste:'.uniqid('', true),
            'data' => $data,
            'descricao' => $descricao,
            'descricao_normalizada' => NormalizadorDescricao::normalizar($descricao),
            'valor_centavos' => $valorCentavos,
            'tipo' => $tipo,
            'category_id' => $categoriaId,
            'categoria_origem' => $origem,
            'ignorada' => false,
        ]);
    }

    protected function categoria(string $slug): int
    {
        return (int) Category::where('slug', $slug)->value('id');
    }

    protected function mesAtual(): string
    {
        return Carbon::now(config('app.timezone'))->format('Y-m');
    }
}
