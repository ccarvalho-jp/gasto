import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { errorMessage } from '@/api/errors';
import type { Transacao, TransacaoTipo } from '@/api/types';
import { useContas, useCategorias, useTransacoesInfinite } from '@/hooks/queries';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { TransactionRow } from '@/components/transaction-row';
import { Button } from '@/components/ui/button';
import { ChipRow, MonthStepper, Segmented } from '@/components/ui/controls';
import { EmptyState, ErrorState, SkeletonList } from '@/components/ui/feedback';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { AppText } from '@/components/ui/text';
import { currentMonthKey } from '@/lib/format';
import { colors, spacing, tabular } from '@/theme/tokens';

type TipoFiltro = 'todas' | TransacaoTipo;

export default function TransacoesScreen() {
  const router = useRouter();

  const [busca, setBusca] = useState('');
  const [mes, setMes] = useState(currentMonthKey());
  const [tipo, setTipo] = useState<TipoFiltro>('todas');
  const [categoriaId, setCategoriaId] = useState<number | null>(null);
  const [contaId, setContaId] = useState<number | null>(null);

  const buscaDebounced = useDebouncedValue(busca);

  const categoriasQuery = useCategorias();
  const contasQuery = useContas();

  const filtros = useMemo(
    () => ({
      mes,
      tipo: tipo === 'todas' ? undefined : tipo,
      categoria_id: categoriaId ?? undefined,
      conta_id: contaId ?? undefined,
      busca: buscaDebounced.trim() ? buscaDebounced.trim() : undefined,
    }),
    [mes, tipo, categoriaId, contaId, buscaDebounced],
  );

  const transacoesQuery = useTransacoesInfinite(filtros);

  const transacoes: Transacao[] = useMemo(
    () => transacoesQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [transacoesQuery.data],
  );
  const total = transacoesQuery.data?.pages[0]?.meta.total ?? 0;

  const temFiltro =
    busca.trim() !== '' || tipo !== 'todas' || categoriaId != null || contaId != null;

  function limparFiltros() {
    setBusca('');
    setTipo('todas');
    setCategoriaId(null);
    setContaId(null);
  }

  return (
    <Screen
      title="Transações"
      subtitle={total > 0 ? `${total} lançamentos no mês` : 'Seu extrato do mês'}
      scroll={false}
      contentStyle={styles.content}>
      <View style={styles.filters}>
        <TextField
          label="Buscar"
          value={busca}
          onChangeText={setBusca}
          placeholder="Descrição do lançamento"
          autoCapitalize="none"
          returnKeyType="search"
        />
        <MonthStepper mes={mes} onChange={setMes} />
        <Segmented
          accessibilityLabel="Filtrar por tipo"
          value={tipo}
          onChange={setTipo}
          options={[
            { value: 'todas', label: 'Todas' },
            { value: 'entrada', label: 'Entradas' },
            { value: 'saida', label: 'Saídas' },
          ]}
        />
        <View style={styles.chipGroup}>
          <AppText variant="micro" color="inkMuted">
            Categoria
          </AppText>
          <ChipRow
            scroll
            value={categoriaId ?? 0}
            onChange={(value) => setCategoriaId(value === 0 ? null : categoriaId === value ? null : value)}
            options={[
              { value: 0, label: 'Todas' },
              ...(categoriasQuery.data ?? []).map((categoria) => ({
                value: categoria.id,
                label: categoria.nome,
              })),
            ]}
          />
        </View>
        <View style={styles.chipGroup}>
          <AppText variant="micro" color="inkMuted">
            Conta
          </AppText>
          <ChipRow
            scroll
            value={contaId ?? 0}
            onChange={(value) => setContaId(value === 0 ? null : contaId === value ? null : value)}
            options={[
              { value: 0, label: 'Todas' },
              ...(contasQuery.data ?? []).map((conta) => ({
                value: conta.id,
                label: conta.nome,
              })),
            ]}
          />
        </View>
        {temFiltro ? <Button title="Limpar filtros" variant="ghost" onPress={limparFiltros} /> : null}
      </View>

      {transacoesQuery.isLoading ? (
        <SkeletonList rows={8} />
      ) : transacoesQuery.isError ? (
        <ErrorState
          message={errorMessage(transacoesQuery.error)}
          onRetry={() => transacoesQuery.refetch()}
        />
      ) : transacoes.length === 0 ? (
        <EmptyState
          icon="search"
          title="Nada encontrado"
          description={
            temFiltro
              ? 'Nenhum lançamento combina com os filtros. Tente limpar.'
              : 'Nenhum lançamento importado neste mês.'
          }
          actionLabel={temFiltro ? 'Limpar filtros' : undefined}
          onAction={temFiltro ? limparFiltros : undefined}
        />
      ) : (
        <FlatList
          style={styles.list}
          data={transacoes}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <TransactionRow
              transacao={item}
              onPress={(transacao) => router.push(`/transacao/${transacao.id}`)}
            />
          )}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          refreshing={transacoesQuery.isRefetching && !transacoesQuery.isFetchingNextPage}
          onRefresh={() => transacoesQuery.refetch()}
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (transacoesQuery.hasNextPage && !transacoesQuery.isFetchingNextPage) {
              void transacoesQuery.fetchNextPage();
            }
          }}
          ListFooterComponent={
            transacoesQuery.isFetchingNextPage ? (
              <ActivityIndicator color={colors.inkMuted} style={styles.footer} />
            ) : transacoes.length > 0 ? (
              <AppText variant="micro" color="inkMuted" style={[styles.footer, tabular]}>
                {transacoes.length} de {total}
              </AppText>
            ) : undefined
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
  },
  filters: {
    gap: spacing.md,
  },
  chipGroup: {
    gap: spacing.sm,
  },
  list: {
    flex: 1,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.hairline,
  },
  footer: {
    paddingVertical: spacing.lg,
    textAlign: 'center',
  },
});
