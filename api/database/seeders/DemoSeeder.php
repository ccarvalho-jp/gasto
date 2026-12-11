<?php

namespace Database\Seeders;

use App\Actions\ImportarTransacoes;
use App\Models\Budget;
use App\Models\Category;
use App\Models\Connection;
use App\Models\User;
use App\Providers\Bank\MockProvider;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;

/**
 * Demo completa: usuário, 3 bancos fictícios conectados, ~3 meses de
 * transações importadas e orçamentos que cobrem os alertas de 80% e 100%.
 *
 * Idempotente: reexecutar não duplica transações (RN1) nem orçamentos.
 * Login: demo@gasto.app / password123
 */
class DemoSeeder extends Seeder
{
    public const EMAIL = 'demo@gasto.app';

    public const SENHA = 'password123';

    /** [geral, mercado, delivery, transporte, lazer, assinaturas] em centavos. */
    private const ORCAMENTOS = [
        'geral' => 250000,
        'mercado' => 70000,
        'delivery' => 10000,
        'transporte' => 50000,
        'lazer' => 10000,
        'assinaturas' => 10000,
    ];

    public function run(): void
    {
        $this->call([CategorySeeder::class, CategoryRuleSeeder::class]);

        $user = User::updateOrCreate(
            ['email' => self::EMAIL],
            [
                'nome' => 'Ana Demo',
                'senha_hash' => Hash::make(self::SENHA),
                'renda_mensal_centavos' => 650000,
                'renda_atualizada_em' => Carbon::now(),
            ],
        );

        $desde = Carbon::now(config('app.timezone'))->startOfMonth()->subMonths(2)->toDateTimeImmutable();
        $importar = app(ImportarTransacoes::class);

        foreach (array_keys(MockProvider::BANCOS) as $banco) {
            $conexao = Connection::updateOrCreate(
                ['user_id' => $user->id, 'banco_codigo' => $banco],
                [
                    'provider' => 'mock',
                    'banco_nome' => MockProvider::BANCOS[$banco],
                    'conexao_ref' => $banco.'#demo-'.$banco,
                    'status' => Connection::STATUS_ATIVA,
                    'consentimento_em' => Carbon::now(),
                    'expira_em' => Carbon::now()->addYear(),
                ],
            );

            $importar->executar($conexao, $desde);
        }

        $this->semearOrcamentos($user);
    }

    private function semearOrcamentos(User $user): void
    {
        $categorias = Category::pluck('id', 'slug');

        for ($m = 2; $m >= 0; $m--) {
            $mes = Carbon::now()->startOfMonth()->subMonths($m)->format('Y-m-01');

            // Geral usa category_id NULL: precisa de whereNull (NULL != NULL em SQL).
            $geral = Budget::query()
                ->where('user_id', $user->id)
                ->where('mes', $mes)
                ->whereNull('category_id')
                ->first() ?? new Budget([
                    'user_id' => $user->id,
                    'mes' => $mes,
                    'category_id' => null,
                ]);
            $geral->limite_centavos = self::ORCAMENTOS['geral'];
            $geral->save();

            foreach (self::ORCAMENTOS as $slug => $limite) {
                if ($slug === 'geral' || ! isset($categorias[$slug])) {
                    continue;
                }

                Budget::updateOrCreate(
                    ['user_id' => $user->id, 'mes' => $mes, 'category_id' => $categorias[$slug]],
                    ['limite_centavos' => $limite],
                );
            }
        }
    }
}
