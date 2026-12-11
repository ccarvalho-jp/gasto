import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { errorMessage } from '@/api/errors';
import { useCategorias, useContas, useCorrigirCategoria, useIgnorarTransacao, useTransacao } from '@/hooks/queries';
import { Button, IconButton } from '@/components/ui/button';
import { Card, Section } from '@/components/ui/card';
import { OptionList } from '@/components/ui/controls';
import { ErrorState, InlineAlert, Skeleton } from '@/components/ui/feedback';
import { Sheet } from '@/components/ui/sheet';
import { TextField } from '@/components/ui/text-field';
import { AppText } from '@/components/ui/text';
import { formatCentavos, formatDate } from '@/lib/format';
import { colors, spacing, tabular } from '@/theme/tokens';

const ORIGEM_LABEL: Record<string, string> = {
  usuario: 'Corrigida por você',
  regra_usuario: 'Aplicada por regra sua',
  regra_padrao: 'Categoria automática',
  nao_categorizada: 'Sem categoria',
};

export default function TransacaoDetalhe() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const id = Number(params.id);
  const idValido = Number.isInteger(id) && id > 0;

  const transacaoQuery = useTransacao(idValido ? id : 0);
  const categoriasQuery = useCategorias();
  const contasQuery = useContas();
  const corrigir = useCorrigirCategoria();
  const ignorar = useIgnorarTransacao();

  const [sheetAberto, setSheetAberto] = useState(false);
  const [categoriaSelecionada, setCategoriaSelecionada] = useState<number | null>(null);
  const [criarRegra, setCriarRegra] = useState(false);
  const [palavraChave, setPalavraChave] = useState('');

  const transacao = transacaoQuery.data;
  const conta = (contasQuery.data ?? []).find((item) => item.id === transacao?.conta_id);

  function abrirSheet() {
    if (!transacao) return;
    setCategoriaSelecionada(transacao.categoria?.id ?? null);
    setCriarRegra(false);
    setPalavraChave('');
    setSheetAberto(true);
  }

  async function salvarCategoria() {
    if (!transacao || categoriaSelecionada == null) return;
    try {
      await corrigir.mutateAsync({
        id: transacao.id,
        body: {
          categoria_id: categoriaSelecionada,
          criar_regra: criarRegra || undefined,
          aplicar_retroativamente: criarRegra ? true : undefined,
          palavra_chave: criarRegra && palavraChave.trim() ? palavraChave.trim() : undefined,
        },
      });
      setSheetAberto(false);
    } catch {
      // erro exibido no sheet
    }
  }

  if (!idValido) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <IconButton name="x" accessibilityLabel="Fechar" onPress={() => router.back()} />
        </View>
        <ErrorState title="Transação não encontrada" message="O identificador não é válido." />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <IconButton name="x" accessibilityLabel="Fechar" onPress={() => router.back()} />
        <AppText variant="heading">Transação</AppText>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {transacaoQuery.isLoading ? (
          <Card>
            <Skeleton width="70%" height={20} />
            <View style={styles.spacer} />
            <Skeleton width="45%" height={28} />
          </Card>
        ) : transacaoQuery.isError ? (
          <ErrorState
            message={errorMessage(transacaoQuery.error)}
            onRetry={() => transacaoQuery.refetch()}
          />
        ) : transacao ? (
          <>
            <Card>
              <AppText variant="bodyMedium">{transacao.descricao}</AppText>
              <AppText
                variant="display"
                color={transacao.tipo === 'entrada' ? 'accentInk' : 'ink'}
                style={tabular}>
                {transacao.tipo === 'entrada' ? '+' : '−'} {formatCentavos(transacao.valor_centavos)}
              </AppText>
              <View style={styles.detailList}>
                <Detail label="Data" value={formatDate(transacao.data)} />
                <Detail label="Tipo" value={transacao.tipo === 'entrada' ? 'Entrada' : 'Saída'} />
                <Detail label="Conta" value={conta ? conta.nome : `Conta ${transacao.conta_id}`} />
                <Detail
                  label="Categoria"
                  value={transacao.categoria?.nome ?? 'Sem categoria'}
                />
                <Detail
                  label="Origem"
                  value={ORIGEM_LABEL[transacao.categoria_origem] ?? transacao.categoria_origem}
                />
              </View>
            </Card>

            <Section title="Categoria" subtitle="Corrija para encaixar o gasto no lugar certo">
              <Button title="Corrigir categoria" variant="secondary" onPress={abrirSheet} />
            </Section>

            <Section title="Cálculo" subtitle="Lançamentos ignorados não entram no mês">
              <Card>
                <View style={styles.toggleRow}>
                  <View style={styles.grow}>
                    <AppText variant="body">Ignorar este lançamento</AppText>
                    <AppText variant="caption" color="inkMuted">
                      {transacao.ignorada
                        ? 'Fora dos totais, orçamento e saldo.'
                        : 'Hoje conta nos totais, orçamento e saldo.'}
                    </AppText>
                  </View>
                  <Switch
                    value={transacao.ignorada}
                    disabled={ignorar.isPending}
                    onValueChange={(value) => ignorar.mutate({ id: transacao.id, ignorada: value })}
                    trackColor={{ true: colors.accent, false: colors.surfaceSunken }}
                    thumbColor={colors.surface}
                    accessibilityLabel="Ignorar este lançamento"
                  />
                </View>
              </Card>
            </Section>
          </>
        ) : null}
      </ScrollView>

      <Sheet
        visible={sheetAberto}
        onClose={() => setSheetAberto(false)}
        title="Corrigir categoria"
        description="A correção vale para esta transação">
        {corrigir.isError ? (
          <InlineAlert variant="danger" title="Não foi possível salvar" description={errorMessage(corrigir.error)} />
        ) : null}

        <OptionList
          options={(categoriasQuery.data ?? []).map((categoria) => ({
            id: categoria.id,
            label: categoria.nome,
            swatch: categoria.cor ?? undefined,
          }))}
          selectedId={categoriaSelecionada}
          onSelect={setCategoriaSelecionada}
        />

        <View style={styles.toggleRow}>
          <View style={styles.grow}>
            <AppText variant="body">Aplicar a descrições semelhantes</AppText>
            <AppText variant="caption" color="inkMuted">
              Cria uma regra para os próximos lançamentos parecidos.
            </AppText>
          </View>
          <Switch
            value={criarRegra}
            onValueChange={setCriarRegra}
            trackColor={{ true: colors.accent, false: colors.surfaceSunken }}
            thumbColor={colors.surface}
            accessibilityLabel="Aplicar a descrições semelhantes"
          />
        </View>

        {criarRegra ? (
          <TextField
            label="Palavra-chave"
            value={palavraChave}
            onChangeText={setPalavraChave}
            placeholder="Deixe em branco para derivar do histórico"
            autoCapitalize="none"
            hint="Usada para reconhecer lançamentos parecidos"
          />
        ) : null}

        <Button
          title="Salvar categoria"
          onPress={salvarCategoria}
          loading={corrigir.isPending}
          disabled={categoriaSelecionada == null}
        />
      </Sheet>
    </SafeAreaView>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <AppText variant="caption" color="inkSecondary">
        {label}
      </AppText>
      <AppText variant="body" style={styles.detailValue}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxxl,
    gap: spacing.xl,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  spacer: { height: spacing.md },
  detailList: { gap: spacing.sm, marginTop: spacing.sm },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  detailValue: { flexShrink: 1, textAlign: 'right' },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  grow: { flex: 1, gap: spacing.xxs },
});
