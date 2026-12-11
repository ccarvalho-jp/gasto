import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';

import { MOCK_MODE } from '@/api/client';
import { errorMessage } from '@/api/errors';
import type { Conexao, SyncResumo } from '@/api/types';
import { useSession } from '@/api/session';
import { useConexoes, useContas, useDesconectarBanco, useSincronizarBanco, useUpdateRenda } from '@/hooks/queries';
import { Button } from '@/components/ui/button';
import { Card, Section } from '@/components/ui/card';
import { EmptyState, ErrorState, InlineAlert, Skeleton } from '@/components/ui/feedback';
import { Screen } from '@/components/ui/screen';
import { Sheet } from '@/components/ui/sheet';
import { TextField } from '@/components/ui/text-field';
import { AppText } from '@/components/ui/text';
import { centavosToInputValue, formatCentavos, formatDateTime, parseReaisToCentavos } from '@/lib/format';
import { colors, spacing, tabular } from '@/theme/tokens';

const STATUS_LABEL: Record<Conexao['status'], string> = {
  pendente: 'Pendente',
  ativa: 'Ativa',
  expirada: 'Expirada',
  erro: 'Com erro',
  revogada: 'Revogada',
};

export default function ConfiguracoesScreen() {
  const router = useRouter();
  const { user, setUser, signOut } = useSession();
  const conexoesQuery = useConexoes();
  const contasQuery = useContas();
  const desconectar = useDesconectarBanco();
  const sincronizar = useSincronizarBanco();
  const updateRenda = useUpdateRenda();

  const [editandoRenda, setEditandoRenda] = useState(false);
  const [rendaTexto, setRendaTexto] = useState('');
  const [rendaErro, setRendaErro] = useState<string | null>(null);
  const [resumoSync, setResumoSync] = useState<SyncResumo | null>(null);

  const conexoes = conexoesQuery.data ?? [];
  const ativas = conexoes.filter((conexao) => conexao.status !== 'revogada');
  const revogadas = conexoes.filter((conexao) => conexao.status === 'revogada');

  function abrirRenda() {
    setRendaTexto(centavosToInputValue(user?.renda_mensal_centavos ?? 0));
    setRendaErro(null);
    setEditandoRenda(true);
  }

  async function salvarRenda() {
    const centavos = parseReaisToCentavos(rendaTexto);
    if (centavos == null) {
      setRendaErro('Valor inválido');
      return;
    }
    try {
      const me = await updateRenda.mutateAsync(centavos);
      setUser(me);
      setEditandoRenda(false);
    } catch (err) {
      setRendaErro(errorMessage(err));
    }
  }

  function confirmarDesconexao(conexao: Conexao) {
    Alert.alert(
      'Desconectar banco',
      `O ${conexao.banco_nome} deixa de ser lido e o histórico permanece no app.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Desconectar',
          style: 'destructive',
          onPress: () => {
            void desconectar.mutateAsync(conexao.id).catch(() => undefined);
          },
        },
      ],
    );
  }

  async function sincronizarConexao(conexao: Conexao) {
    setResumoSync(null);
    try {
      const resumo = await sincronizar.mutateAsync(conexao.id);
      setResumoSync(resumo);
    } catch {
      setResumoSync(null);
    }
  }

  return (
    <Screen
      title="Configurações"
      refreshing={conexoesQuery.isRefetching}
      onRefresh={() => conexoesQuery.refetch()}>
      <Section title="Renda mensal" subtitle="Base do cálculo do quanto ainda sobra">
        <Card>
          <View style={styles.rowBetween}>
            <View style={styles.grow}>
              <AppText variant="caption" color="inkSecondary">
                Renda declarada
              </AppText>
              <AppText variant="money" style={tabular}>
                {user?.renda_informada ? formatCentavos(user.renda_mensal_centavos) : 'Não informada'}
              </AppText>
            </View>
            <Button
              title={user?.renda_informada ? 'Editar' : 'Informar'}
              variant="secondary"
              fullWidth={false}
              onPress={abrirRenda}
            />
          </View>
        </Card>
      </Section>

      <Section title="Contas conectadas" subtitle="Bancos fictícios usados no Gastô">
        {conexoesQuery.isLoading ? (
          <Card>
            <Skeleton width="70%" height={18} />
            <View style={styles.block} />
            <Skeleton width="50%" height={14} />
          </Card>
        ) : conexoesQuery.isError ? (
          <ErrorState message={errorMessage(conexoesQuery.error)} onRetry={() => conexoesQuery.refetch()} />
        ) : ativas.length === 0 ? (
          <Card>
            <EmptyState
              icon="link"
              title="Nenhum banco conectado"
              description="Conecte um banco fictício para importar o extrato."
              actionLabel="Conectar banco"
              onAction={() => router.push('/conectar-banco')}
            />
          </Card>
        ) : (
          <View style={styles.list}>
            {ativas.map((conexao) => (
              <Card key={conexao.id}>
                <View style={styles.rowBetween}>
                  <View style={styles.grow}>
                    <AppText variant="bodyMedium">{conexao.banco_nome}</AppText>
                    <AppText variant="caption" color="inkMuted">
                      {STATUS_LABEL[conexao.status]} ·{' '}
                      {conexao.ultima_sincronizacao_em
                        ? `sincronizado em ${formatDateTime(conexao.ultima_sincronizacao_em)}`
                        : 'nunca sincronizado'}
                    </AppText>
                  </View>
                </View>
                <View style={styles.rowActions}>
                  <Button
                    title="Sincronizar"
                    variant="secondary"
                    fullWidth={false}
                    loading={sincronizar.isPending && sincronizar.variables === conexao.id}
                    onPress={() => sincronizarConexao(conexao)}
                  />
                  <Button
                    title="Desconectar"
                    variant="ghost"
                    fullWidth={false}
                    onPress={() => confirmarDesconexao(conexao)}
                  />
                </View>
              </Card>
            ))}
          </View>
        )}

        {resumoSync ? (
          <InlineAlert
            variant={resumoSync.erros > 0 ? 'warn' : 'success'}
            title={`Sincronizado: ${resumoSync.novas} novas, ${resumoSync.duplicadas} duplicadas`}
            description={`${resumoSync.categorizadas} categorizadas · ${resumoSync.transferencias_pareadas} transferências pareadas`}
          />
        ) : null}

        {revogadas.length > 0 ? (
          <Card tone="sunken">
            <View style={styles.block}>
              <AppText variant="label">Conexões revogadas</AppText>
            </View>
            <View style={styles.list}>
              {revogadas.map((conexao) => (
                <AppText key={conexao.id} variant="caption" color="inkSecondary">
                  {conexao.banco_nome} — o histórico continua no app, mas não é mais lido.
                </AppText>
              ))}
            </View>
          </Card>
        ) : null}
      </Section>

      <Section title="Contas" subtitle="Saldo informativo (não entra no cálculo do mês)">
        {contasQuery.isLoading ? (
          <Card>
            <Skeleton width="60%" height={16} />
          </Card>
        ) : (contasQuery.data ?? []).length === 0 ? (
          <Card>
            <AppText variant="caption" color="inkMuted">
              Nenhuma conta importada ainda.
            </AppText>
          </Card>
        ) : (
          <Card>
            <View style={styles.list}>
              {(contasQuery.data ?? []).map((conta) => (
                <View key={conta.id} style={styles.rowBetween}>
                  <View style={styles.grow}>
                    <AppText variant="body">{conta.nome}</AppText>
                    <AppText variant="caption" color="inkMuted">
                      {conta.banco} · {conta.tipo === 'poupanca' ? 'Poupança' : 'Corrente'}
                    </AppText>
                  </View>
                  <AppText variant="bodyMedium" style={tabular}>
                    {formatCentavos(conta.saldo_centavos)}
                  </AppText>
                </View>
              ))}
            </View>
          </Card>
        )}
      </Section>

      <Section title="Conta de acesso">
        <Card>
          <View style={styles.grow}>
            <AppText variant="body">{user?.nome ?? 'Você'}</AppText>
            <AppText variant="caption" color="inkMuted">
              {user?.email}
            </AppText>
          </View>
          <View style={styles.block} />
          <Button title="Sair" variant="danger" onPress={() => void signOut()} />
        </Card>
      </Section>

      <Section title="Sobre">
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.mint }} />
            <View style={styles.grow}>
              <AppText variant="label">Tudo conectado</AppText>
              <AppText variant="caption" color="inkMuted">
                Seus dados sincronizam com segurança.
              </AppText>
            </View>
          </View>
          {MOCK_MODE !== 'false' ? (
            <AppText variant="caption" color="inkMuted">
              Modo de exemplo ativo (dados fictícios).
            </AppText>
          ) : null}
          <AppText variant="caption" color="inkMuted">
            Gastô · versão {Constants.expoConfig?.version ?? '1.0.0'}
          </AppText>
        </Card>
      </Section>

      <Sheet
        visible={editandoRenda}
        onClose={() => setEditandoRenda(false)}
        title="Renda mensal"
        description="Some salário e entradas fixas do mês">
        <TextField
          label="Renda mensal"
          value={rendaTexto}
          onChangeText={setRendaTexto}
          keyboardType="numeric"
          prefix="R$"
          placeholder="0,00"
          error={rendaErro}
          autoFocus
        />
        <Button title="Salvar" onPress={salvarRenda} loading={updateRenda.isPending} />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1, gap: spacing.xxs },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  rowActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  list: { gap: spacing.lg },
  block: { height: spacing.sm },
});
