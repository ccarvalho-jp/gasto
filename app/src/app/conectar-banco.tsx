import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { errorMessage } from '@/api/errors';
import type { Banco, SyncResumo } from '@/api/types';
import { useBancos, useConectarBanco, useSincronizarBanco } from '@/hooks/queries';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState, ErrorState, InlineAlert, Skeleton } from '@/components/ui/feedback';
import { Icon, type IconName } from '@/components/ui/icon';
import { AppText } from '@/components/ui/text';
import { colors, radius, spacing, tabular } from '@/theme/tokens';

type Etapa = 'bancos' | 'consentimento' | 'importando' | 'resumo';

export default function ConectarBancoScreen() {
  const router = useRouter();
  const bancosQuery = useBancos();
  const conectar = useConectarBanco();
  const sincronizar = useSincronizarBanco();

  const [etapa, setEtapa] = useState<Etapa>('bancos');
  const [banco, setBanco] = useState<Banco | null>(null);
  const [progresso, setProgresso] = useState(0);
  const [resumo, setResumo] = useState<SyncResumo | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function autorizar() {
    if (!banco) return;
    setEtapa('importando');
    setError(null);
    setProgresso(0);
    try {
      const conexao = await conectar.mutateAsync(banco.codigo);
      setProgresso(1);
      const resultado = await sincronizar.mutateAsync(conexao.id);
      setProgresso(3);
      setResumo(resultado);
      setEtapa('resumo');
    } catch (err) {
      setError(errorMessage(err));
      setEtapa('consentimento');
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        {etapa === 'bancos' ? (
          <>
            <View style={styles.heading}>
              <AppText variant="title">Conectar banco</AppText>
              <AppText variant="body" color="inkSecondary">
                Nenhuma conexão é real: usamos bancos fictícios para você testar o Gastô.
              </AppText>
            </View>

            {bancosQuery.isLoading ? (
              <View style={styles.list}>
                {[0, 1, 2].map((item) => (
                  <Skeleton key={item} width="100%" height={72} rounded={12} />
                ))}
              </View>
            ) : bancosQuery.isError ? (
              <ErrorState
                message={errorMessage(bancosQuery.error)}
                onRetry={() => bancosQuery.refetch()}
              />
            ) : (bancosQuery.data ?? []).length === 0 ? (
              <EmptyState
                icon="cloud-off"
                title="Nenhum banco disponível"
                description="O provedor de exemplo não retornou bancos agora."
                actionLabel="Tentar de novo"
                onAction={() => bancosQuery.refetch()}
              />
            ) : (
              <View style={styles.list}>
                {(bancosQuery.data ?? []).map((item) => (
                  <Pressable
                    key={item.codigo}
                    accessibilityRole="button"
                    accessibilityLabel={`Conectar ${item.nome}`}
                    onPress={() => {
                      setBanco(item);
                      setEtapa('consentimento');
                    }}
                    style={({ pressed }) => [styles.bankRow, pressed && styles.pressed]}>
                    <View style={styles.bankBadge}>
                      <AppText variant="heading" color="accentInk">
                        {item.nome.charAt(0)}
                      </AppText>
                    </View>
                    <View style={styles.bankText}>
                      <AppText variant="bodyMedium">{item.nome}</AppText>
                      <AppText variant="caption" color="inkMuted">
                        Conta corrente e poupança
                      </AppText>
                    </View>
                    <Icon name="chevron-right" color={colors.inkMuted} />
                  </Pressable>
                ))}
              </View>
            )}

            <Button title="Pular por agora" variant="ghost" onPress={() => router.replace('/dashboard')} />
          </>
        ) : null}

        {etapa === 'consentimento' && banco ? (
          <>
            <View style={styles.heading}>
              <AppText variant="title">Autorizar {banco.nome}</AppText>
              <AppText variant="body" color="inkSecondary">
                Você escolhe o que liberar. Pode desligar quando quiser.
              </AppText>
            </View>

            {error ? <InlineAlert variant="danger" title="Não foi possível conectar" description={error} /> : null}

            <Card style={styles.consentCard}>
              <ConsentLine icon="eye" title="O que será acessado" text="Suas contas e o extrato, somente para leitura." />
              <ConsentLine icon="help-circle" title="Por quê" text="Para categorizar os gastos e montar seu mês." />
              <ConsentLine icon="clock" title="Por quanto tempo" text="12 meses, renovável. Revogável a qualquer momento." />
            </Card>

            <View style={styles.actions}>
              <Button title="Autorizar" onPress={autorizar} />
              <Button title="Cancelar" variant="ghost" onPress={() => setEtapa('bancos')} />
            </View>
          </>
        ) : null}

        {etapa === 'importando' && banco ? (
          <>
            <View style={styles.heading}>
              <AppText variant="title">Importando extrato</AppText>
              <AppText variant="body" color="inkSecondary">
                Isso leva alguns segundos. Não feche o app.
              </AppText>
            </View>
            <View style={styles.steps}>
              <StepRow label={`Conectando com ${banco.nome}`} state={progresso >= 1 ? 'done' : 'active'} />
              <StepRow label="Lendo contas e transações" state={progresso >= 2 ? 'done' : progresso === 1 ? 'active' : 'idle'} />
              <StepRow label="Categorizando e pareando transferências" state={progresso >= 3 ? 'done' : progresso === 1 ? 'idle' : 'active'} />
            </View>
          </>
        ) : null}

        {etapa === 'resumo' && resumo ? (
          <>
            <View style={styles.heading}>
              <AppText variant="title">Tudo importado</AppText>
              <AppText variant="body" color="inkSecondary">
                {banco?.nome} conectado. Veja o resumo do que chegou.
              </AppText>
            </View>

            {resumo.erros > 0 ? (
              <InlineAlert
                variant="warn"
                title={`${resumo.erros} item(ns) não puderam ser lidos`}
                description="Os demais foram importados normalmente."
              />
            ) : null}

            <Card>
              <View style={styles.metrics}>
                <Metric label="Recebidas" value={resumo.recebidas} />
                <Metric label="Novas" value={resumo.novas} />
                <Metric label="Duplicadas" value={resumo.duplicadas} />
                <Metric label="Categorizadas" value={resumo.categorizadas} />
                <Metric label="Transferências pareadas" value={resumo.transferencias_pareadas} />
                <Metric label="Ignoradas" value={resumo.ignoradas} />
              </View>
            </Card>

            <View style={styles.actions}>
              <Button title="Ver meu mês" onPress={() => router.replace('/dashboard')} />
              <Button
                title="Conectar outro banco"
                variant="ghost"
                onPress={() => {
                  setResumo(null);
                  setBanco(null);
                  setProgresso(0);
                  setEtapa('bancos');
                }}
              />
            </View>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function ConsentLine({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  return (
    <View style={styles.consentLine}>
      <Icon name={icon} color={colors.accentInk} />
      <View style={styles.consentText}>
        <AppText variant="label">{title}</AppText>
        <AppText variant="caption" color="inkSecondary">
          {text}
        </AppText>
      </View>
    </View>
  );
}

function StepRow({ label, state }: { label: string; state: 'done' | 'active' | 'idle' }) {
  return (
    <View style={styles.stepRow}>
      <View style={styles.stepIcon}>
        {state === 'done' ? (
          <Icon name="check-circle" color={colors.accent} />
        ) : state === 'active' ? (
          <ActivityIndicator color={colors.inkMuted} size="small" />
        ) : (
          <Icon name="circle" color={colors.hairlineStrong} />
        )}
      </View>
      <AppText variant="body" color={state === 'idle' ? 'inkMuted' : 'ink'}>
        {label}
      </AppText>
    </View>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.metric}>
      <AppText variant="money" style={tabular}>
        {value}
      </AppText>
      <AppText variant="caption" color="inkSecondary">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  content: {
    flexGrow: 1,
    gap: spacing.xl,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xxl,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  heading: { gap: spacing.sm },
  list: { gap: spacing.md },
  bankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 72,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
  },
  pressed: { opacity: 0.7 },
  bankBadge: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bankText: { flex: 1, gap: spacing.xxs },
  consentCard: { gap: spacing.lg },
  consentLine: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  consentText: { flex: 1, gap: spacing.xxs },
  actions: { gap: spacing.sm, marginTop: 'auto' },
  steps: { gap: spacing.lg },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  stepIcon: { width: 24, alignItems: 'center' },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg },
  metric: { minWidth: 120, gap: spacing.xxs },
});
