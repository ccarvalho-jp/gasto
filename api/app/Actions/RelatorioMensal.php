<?php

namespace App\Actions;

use App\Domain\CalculadoraAlerta;
use App\Domain\Competencia;
use App\Models\Budget;
use App\Models\Category;
use App\Models\Transaction;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

/**
 * Agregações mensais do domínio (RN5, RN6, RN7), sempre derivadas das
 * transações — nunca de valores persistidos. Só `saida` não ignorada conta
 * como gasto; `entrada` não ignorada é informativa.
 */
final class RelatorioMensal
{
    /** @return array<int,int> category_id => gasto_centavos */
    public function gastoPorCategoria(int $userId, CarbonImmutable $mes): array
    {
        return Transaction::query()
            ->where('user_id', $userId)
            ->where('tipo', Transaction::TIPO_SAIDA)
            ->where('ignorada', false)
            ->doMes($mes)
            ->groupBy('category_id')
            ->selectRaw('category_id, SUM(valor_centavos) as total')
            ->pluck('total', 'category_id')
            ->map(fn ($v) => (int) $v)
            ->all();
    }

    public function gastoTotal(int $userId, CarbonImmutable $mes): int
    {
        return (int) Transaction::query()
            ->where('user_id', $userId)
            ->where('tipo', Transaction::TIPO_SAIDA)
            ->where('ignorada', false)
            ->doMes($mes)
            ->sum('valor_centavos');
    }

    public function entradasRecebidas(int $userId, CarbonImmutable $mes): int
    {
        return (int) Transaction::query()
            ->where('user_id', $userId)
            ->where('tipo', Transaction::TIPO_ENTRADA)
            ->where('ignorada', false)
            ->doMes($mes)
            ->sum('valor_centavos');
    }

    /**
     * Orçamentos do mês com progresso e alerta (RN5/RN6).
     *
     * @return Collection<int, array<string,mixed>>
     */
    public function orcamentos(int $userId, CarbonImmutable $mes): Collection
    {
        $gastos = $this->gastoPorCategoria($userId, $mes);
        $gastoGeral = array_sum($gastos);

        $orcamentos = Budget::query()
            ->where('user_id', $userId)
            ->where('mes', $mes->format('Y-m-01'))
            ->orderByRaw('category_id IS NULL DESC') // geral primeiro
            ->orderBy('category_id')
            ->get();

        $nomes = Category::whereIn('id', $orcamentos->pluck('category_id')->filter()->all())
            ->pluck('nome', 'id');

        return $orcamentos->map(function (Budget $b) use ($gastos, $gastoGeral, $nomes) {
            $gasto = $b->category_id === null
                ? $gastoGeral
                : ($gastos[$b->category_id] ?? 0);

            return [
                'escopo' => $b->category_id === null ? 'geral' : 'categoria',
                'categoria_id' => $b->category_id,
                'categoria_nome' => $b->category_id === null ? null : $nomes[$b->category_id] ?? null,
                'limite_centavos' => $b->limite_centavos,
                'gasto_centavos' => $gasto,
                'percentual' => CalculadoraAlerta::percentual($gasto, $b->limite_centavos),
                'alerta' => CalculadoraAlerta::nivel($gasto, $b->limite_centavos),
            ];
        });
    }

    /** @return array<string,mixed> payload do dashboard */
    public function dashboard(User $user, CarbonImmutable $mes): array
    {
        $gastos = $this->gastoPorCategoria((int) $user->id, $mes);
        $totalGastos = array_sum($gastos);
        $rendaInformada = $user->rendaInformada();
        $renda = $user->renda_mensal_centavos;

        $categorias = Category::query()
            ->whereIn('id', array_keys($gastos))
            ->get(['id', 'nome', 'slug', 'cor'])
            ->map(fn (Category $c) => [
                'id' => $c->id,
                'nome' => $c->nome,
                'slug' => $c->slug,
                'cor' => $c->cor,
                'gasto_centavos' => $gastos[$c->id] ?? 0,
                'percentual' => $totalGastos > 0
                    ? intdiv(($gastos[$c->id] ?? 0) * 100, $totalGastos)
                    : 0,
            ])
            ->sortByDesc('gasto_centavos')
            ->values()
            ->all();

        $alertas = $this->orcamentos((int) $user->id, $mes)
            ->filter(fn (array $o) => $o['alerta'] !== CalculadoraAlerta::OK)
            ->values();

        $nomesCategorias = Category::whereIn('id', $alertas->pluck('categoria_id')->filter()->all())
            ->pluck('nome', 'id');

        $alertas = $alertas
            ->map(fn (array $o) => [
                'escopo' => $o['escopo'],
                'categoria_id' => $o['categoria_id'],
                'categoria_nome' => $o['categoria_id'] === null ? null : $nomesCategorias[$o['categoria_id']] ?? null,
                'nivel' => $o['alerta'],
                'percentual' => $o['percentual'],
            ])
            ->all();

        return [
            'mes' => Competencia::chave($mes),
            'renda_mensal_centavos' => $renda,
            'renda_informada' => $rendaInformada,
            'gastos_centavos' => $totalGastos,
            'saldo_disponivel_centavos' => $rendaInformada ? ($renda - $totalGastos) : null,
            'entradas_recebidas_centavos' => $this->entradasRecebidas((int) $user->id, $mes),
            'total_transacoes' => Transaction::query()
                ->where('user_id', $user->id)
                ->where('ignorada', false)
                ->doMes($mes)
                ->count(),
            'categorias' => $categorias,
            'alertas' => $alertas,
            'ultima_sincronizacao_em' => ($ultima = $user->connections()
                ->whereNotNull('ultima_sincronizacao_em')
                ->max('ultima_sincronizacao_em'))
                ? Carbon::parse($ultima)->toIso8601String()
                : null,
        ];
    }
}
