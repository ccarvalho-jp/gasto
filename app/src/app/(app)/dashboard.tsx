import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { errorMessage } from '@/api/errors';
import { useDashboard, useOrcamentos } from '@/hooks/queries';
import { OrcamentoRow } from '@/components/orcamento-row';
import { Card, Section } from '@/components/ui/card';
import { Mascot } from '@/components/mascot';
import { BudgetRing, CategoryBars, ProgressBar } from '@/components/ui/charts';
import { MonthStepper } from '@/components/ui/controls';
import { EmptyState, ErrorState, InlineAlert, Skeleton, SkeletonChart } from '@/components/ui/feedback';
import { Screen } from '@/components/ui/screen';
import { AppText } from '@/components/ui/text';
import { currentMonthKey, formatCentavos, formatDateTime, formatPercent, monthLabel } from '@/lib/format';
import { spacing, tabular } from '@/theme/tokens';

export default function DashboardScreen() {
  const router = useRouter();
  const [mes, setMes] = useState(currentMonthKey());

  const dashboardQuery = useDashboard(mes);
  const orcamentosQuery = useOrcamentos(mes);

  const data = dashboardQuery.data;
  const orcamentos = orcamentosQuery.data ?? [];

  const saldo = data?.saldo_disponivel_centavos ?? null;
  const rendaInformada = data?.renda_informada ?? false;
  const percentGasto =
    data && data.renda_mensal_centavos
      ? Math.round((data.gastos_centavos * 100) / data.renda_mensal_centavos)
      : 0;
  const mood = percentGasto >= 100 ? 'worried' : percentGasto >= 80 ? 'thoughtful' : 'happy';

  return (
    <Screen
      title="Dashboard"
      subtitle={monthLabel(mes)}
      headerRight={<Mascot size={38} mood={mood} />}
      refreshing={dashboardQuery.isRefetching}
      onRefresh={() => {
        void dashboardQuery.refetch();
        void orcamentosQuery.refetch();
      }}>
      <MonthStepper mes={mes} onChange={setMes} />

      {dashboardQuery.isLoading ? (
        <>
          <Skeleton width="100%" height={120} rounded={12} />
          <SkeletonChart />
        </>
      ) : dashboardQuery.isError ? (
        <ErrorState message={errorMessage(dashboardQuery.error)} onRetry={() => dashboardQuery.refetch()} />
      ) : data ? (
        <>
          {!rendaInformada || saldo == null ? (
            <Card>
              <AppText variant="caption" color="inkSecondary">
                Ainda pode gastar
              </AppText>
              <AppText variant="title">Renda não informada</AppText>
              <AppText variant="caption" color="inkMuted">
                Informe sua renda para ver o quanto ainda sobra neste mês.
              </AppText>
              <AppText
                accessibilityRole="button"
                color="accentInk"
                variant="label"
                onPress={() => router.push('/onboarding')}
                style={styles.link}>
                Informar renda
              </AppText>
            </Card>
          ) : (
            <Card style={styles.hero}>
              <View style={styles.heroText}>
                <AppText variant="caption" color="inkSecondary">
                  Ainda pode gastar
                </AppText>
                <AppText
                  variant="money"
                  color={saldo >= 0 ? 'ink' : 'danger'}
                  style={tabular}
                  accessibilityLabel={`Ainda pode gastar ${formatCentavos(saldo)}`}>
                  {formatCentavos(saldo)}
                </AppText>
                <AppText variant="caption" color="inkMuted">
                  de {formatCentavos(data.renda_mensal_centavos)} de renda em {monthLabel(mes)}
                </AppText>
              </View>
              {data.renda_mensal_centavos ? (
                <BudgetRing
                  percent={Math.round((data.gastos_centavos * 100) / data.renda_mensal_centavos)}
                  size={112}>
                  <AppText variant="heading" style={tabular}>
                    {Math.round((data.gastos_centavos * 100) / data.renda_mensal_centavos)}%
                  </AppText>
                  <AppText variant="micro" color="inkMuted">
                    da renda
                  </AppText>
                </BudgetRing>
              ) : null}
            </Card>
          )}

          <Card>
            <View style={styles.statRow}>
              <View style={styles.stat}>
                <AppText variant="caption" color="inkSecondary">
                  Gasto no mês
                </AppText>
                <AppText variant="title" style={tabular}>
                  {formatCentavos(data.gastos_centavos)}
                </AppText>
              </View>
              <View style={[styles.stat, styles.statRight]}>
                <AppText variant="caption" color="inkSecondary">
                  Entradas recebidas
                </AppText>
                <AppText variant="title" color="accentInk" style={tabular}>
                  {formatCentavos(data.entradas_recebidas_centavos)}
                </AppText>
              </View>
            </View>
            {rendaInformada && data.renda_mensal_centavos ? (
              <View style={styles.gap}>
                <ProgressBar
                  percent={Math.round((data.gastos_centavos * 100) / data.renda_mensal_centavos)}
                  showMarks={false}
                  accessibilityLabel={`Gasto de ${formatPercent(
                    Math.round((data.gastos_centavos * 100) / data.renda_mensal_centavos),
                  )} da renda`}
                />
                <AppText variant="caption" color="inkMuted">
                  {formatPercent(Math.round((data.gastos_centavos * 100) / data.renda_mensal_centavos))} da renda gasta
                </AppText>
              </View>
            ) : null}
          </Card>
        </>
      ) : null}

      {dashboardQuery.isLoading ? null : data && data.categorias.length > 0 ? (
        <Section title="Gasto por categoria" subtitle={`${data.total_transacoes} transações no mês`}>
          <Card>
            <CategoryBars items={data.categorias} />
          </Card>
        </Section>
      ) : data && data.total_transacoes > 0 ? (
        <Section title="No que você gastou">
          <Card>
            <EmptyState
              icon="tag"
              title="Nada categorizado ainda"
              description="Os gastos deste mês ainda não têm categoria. Ajuste em Transações."
              actionLabel="Ver transações"
              onAction={() => router.push('/transacoes')}
            />
          </Card>
        </Section>
      ) : data ? (
        <Section title="No que você gastou">
          <Card>
            <EmptyState
              icon="inbox"
              title="Sem gastos neste mês"
              description="Nada foi importado para este mês ainda."
              actionLabel="Conectar banco"
              onAction={() => router.push('/conectar-banco')}
            />
          </Card>
        </Section>
      ) : null}

      <Section title="Orçamento do mês" subtitle="Marcas em 80% e 100% do limite">
        {orcamentosQuery.isLoading ? (
          <Card>
            <SkeletonChart bars={3} />
          </Card>
        ) : orcamentos.length === 0 ? (
          <Card>
            <EmptyState
              icon="target"
              title="Sem orçamento definido"
              description="Defina um limite geral e por categoria para acompanhar o mês."
              actionLabel="Definir orçamento"
              onAction={() => router.push('/orcamento')}
            />
          </Card>
        ) : (
          <Card>
            <View style={styles.gap}>
              {orcamentos.map((orcamento) => (
                <OrcamentoRow
                  key={`${orcamento.escopo}-${orcamento.categoria_id ?? 'geral'}`}
                  orcamento={orcamento}
                  onPress={() => router.push('/orcamento')}
                />
              ))}
            </View>
          </Card>
        )}
      </Section>

      {data && data.alertas.length > 0 ? (
        <Section title="Avisos">
          <View style={styles.gap}>
            {data.alertas.map((alerta, index) => (
              <InlineAlert
                key={`${alerta.escopo}-${alerta.categoria_id ?? 'geral'}-${index}`}
                variant={alerta.nivel === 'estourado' ? 'danger' : 'warn'}
                title={
                  alerta.escopo === 'geral'
                    ? `Orçamento geral em ${formatPercent(alerta.percentual)}`
                    : `${alerta.categoria_nome ?? 'Categoria'} em ${formatPercent(alerta.percentual)}`
                }
                description={
                  alerta.nivel === 'estourado'
                    ? 'Você passou do limite deste orçamento.'
                    : 'Você passou de 80% deste orçamento.'
                }
              />
            ))}
          </View>
        </Section>
      ) : null}

      {data?.ultima_sincronizacao_em ? (
        <AppText variant="micro" color="inkMuted" style={tabular}>
          Última sincronização: {formatDateTime(data.ultima_sincronizacao_em)}
        </AppText>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.lg,
  },
  heroText: {
    flex: 1,
    gap: spacing.xxs,
  },
  link: {
    paddingVertical: spacing.sm,
  },
  statRow: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  stat: {
    flex: 1,
    gap: spacing.xxs,
  },
  statRight: {
    alignItems: 'flex-end',
  },
  gap: {
    gap: spacing.lg,
  },
});
