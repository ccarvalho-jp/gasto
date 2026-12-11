import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { errorMessage } from '@/api/errors';
import type { Orcamento } from '@/api/types';
import {
  useCategorias,
  useDefinirOrcamentoCategoria,
  useDefinirOrcamentoGeral,
  useOrcamentos,
  useRemoverOrcamentoCategoria,
} from '@/hooks/queries';
import { OrcamentoRow } from '@/components/orcamento-row';
import { Button } from '@/components/ui/button';
import { Card, Section } from '@/components/ui/card';
import { MonthStepper, OptionList } from '@/components/ui/controls';
import { EmptyState, ErrorState, InlineAlert, SkeletonChart } from '@/components/ui/feedback';
import { Screen } from '@/components/ui/screen';
import { Sheet } from '@/components/ui/sheet';
import { TextField } from '@/components/ui/text-field';
import { centavosToInputValue, currentMonthKey, monthLabel, parseReaisToCentavos } from '@/lib/format';
import { getMonitoredCategories } from '@/lib/preferences';
import { spacing } from '@/theme/tokens';

type Editando = { tipo: 'geral' } | { tipo: 'categoria'; id: number; nome: string };

export default function OrcamentoScreen() {
  const [mes, setMes] = useState(currentMonthKey());
  const orcamentosQuery = useOrcamentos(mes);
  const categoriasQuery = useCategorias();

  const definirGeral = useDefinirOrcamentoGeral();
  const definirCategoria = useDefinirOrcamentoCategoria();
  const removerCategoria = useRemoverOrcamentoCategoria();

  const [editando, setEditando] = useState<Editando | null>(null);
  const [adicionando, setAdicionando] = useState(false);
  const [valor, setValor] = useState('');
  const [monitoradas, setMonitoradas] = useState<number[] | null>(null);

  useEffect(() => {
    let active = true;
    void getMonitoredCategories().then((ids) => {
      if (active) setMonitoradas(ids);
    });
    return () => {
      active = false;
    };
  }, []);

  const orcamentos = orcamentosQuery.data ?? [];
  const geral = orcamentos.find((item) => item.escopo === 'geral') ?? null;
  const porCategoria = orcamentos.filter((item) => item.escopo === 'categoria');

  const categorias = (categoriasQuery.data ?? []).filter((categoria) => !categoria.is_sistema);
  const semOrcamento = categorias.filter(
    (categoria) => !porCategoria.some((item) => item.categoria_id === categoria.id),
  );
  const sugestoes =
    monitoradas && monitoradas.length > 0
      ? [...semOrcamento].sort(
          (a, b) => Number(monitoradas.includes(b.id)) - Number(monitoradas.includes(a.id)),
        )
      : semOrcamento;

  const salvando = definirGeral.isPending || definirCategoria.isPending;
  const erroSalvar = definirGeral.error ?? definirCategoria.error;

  function abrirGeral() {
    setValor(centavosToInputValue(geral?.limite_centavos ?? 0));
    setEditando({ tipo: 'geral' });
  }

  function abrirCategoria(orcamento: Orcamento) {
    if (orcamento.categoria_id == null) return;
    setValor(centavosToInputValue(orcamento.limite_centavos));
    setEditando({
      tipo: 'categoria',
      id: orcamento.categoria_id,
      nome: orcamento.categoria_nome ?? 'Categoria',
    });
  }

  function abrirNova(id: number, nome: string) {
    setAdicionando(false);
    setValor('');
    setEditando({ tipo: 'categoria', id, nome });
  }

  async function salvar() {
    const centavos = parseReaisToCentavos(valor);
    if (centavos == null || !editando) return;
    try {
      if (editando.tipo === 'geral') {
        await definirGeral.mutateAsync({ mes, limite: centavos });
      } else {
        await definirCategoria.mutateAsync({ mes, categoriaId: editando.id, limite: centavos });
      }
      setEditando(null);
    } catch {
      // erro exibido no próprio sheet
    }
  }

  async function remover() {
    if (!editando || editando.tipo !== 'categoria') return;
    try {
      await removerCategoria.mutateAsync({ mes, categoriaId: editando.id });
      setEditando(null);
    } catch {
      // erro exibido no próprio sheet
    }
  }

  return (
    <Screen
      title="Orçamento"
      subtitle={monthLabel(mes)}
      refreshing={orcamentosQuery.isRefetching}
      onRefresh={() => orcamentosQuery.refetch()}>
      <MonthStepper mes={mes} onChange={setMes} />

      {orcamentosQuery.isLoading ? (
        <Card>
          <SkeletonChart bars={4} />
        </Card>
      ) : orcamentosQuery.isError ? (
        <ErrorState
          message={errorMessage(orcamentosQuery.error)}
          onRetry={() => orcamentosQuery.refetch()}
        />
      ) : (
        <>
          <Section title="Limite geral" subtitle="O teto de gastos do mês inteiro">
            <Card>
              {geral ? (
                <OrcamentoRow orcamento={geral} onPress={abrirGeral} />
              ) : (
                <EmptyState
                  icon="target"
                  title="Sem limite geral"
                  description="Defina quanto você pretende gastar no mês."
                  actionLabel="Definir limite"
                  onAction={abrirGeral}
                />
              )}
            </Card>
          </Section>

          <Section
            title="Por categoria"
            subtitle="Limites separados por tipo de gasto"
            action={
              <Button
                title="Adicionar"
                icon="plus"
                variant="ghost"
                fullWidth={false}
                onPress={() => setAdicionando(true)}
              />
            }>
            <Card>
              {porCategoria.length === 0 ? (
                <EmptyState
                  icon="tag"
                  title="Nenhum limite por categoria"
                  description="Escolha categorias para acompanhar de perto."
                  actionLabel="Adicionar categoria"
                  onAction={() => setAdicionando(true)}
                />
              ) : (
                <View style={styles.list}>
                  {porCategoria.map((orcamento) => (
                    <OrcamentoRow
                      key={orcamento.categoria_id ?? 'geral'}
                      orcamento={orcamento}
                      onPress={() => abrirCategoria(orcamento)}
                    />
                  ))}
                </View>
              )}
            </Card>
          </Section>
        </>
      )}

      <Sheet
        visible={editando !== null}
        onClose={() => setEditando(null)}
        title={editando?.tipo === 'geral' ? 'Limite geral' : editando?.nome ?? 'Categoria'}
        description={`Vale para ${monthLabel(mes)}`}>
        {erroSalvar ? (
          <InlineAlert variant="danger" title="Não foi possível salvar" description={errorMessage(erroSalvar)} />
        ) : null}
        <TextField
          label="Limite mensal"
          value={valor}
          onChangeText={setValor}
          keyboardType="numeric"
          prefix="R$"
          placeholder="0,00"
          autoFocus
        />
        <View style={styles.sheetActions}>
          <Button title="Salvar limite" onPress={salvar} loading={salvando} />
          {editando?.tipo === 'categoria' ? (
            <Button
              title="Remover limite"
              variant="danger"
              onPress={remover}
              loading={removerCategoria.isPending}
            />
          ) : null}
        </View>
      </Sheet>

      <Sheet
        visible={adicionando}
        onClose={() => setAdicionando(false)}
        title="Adicionar categoria"
        description="Escolha o que quer limitar neste mês">
        <OptionList
          options={sugestoes.map((categoria) => ({
            id: categoria.id,
            label: categoria.nome,
            swatch: categoria.cor ?? undefined,
          }))}
          selectedId={null}
          onSelect={(id) => {
            const categoria = sugestoes.find((item) => item.id === id);
            if (categoria) abrirNova(categoria.id, categoria.nome);
          }}
          emptyLabel="Todas as categorias já têm limite"
        />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.xl,
  },
  sheetActions: {
    gap: spacing.sm,
  },
});
