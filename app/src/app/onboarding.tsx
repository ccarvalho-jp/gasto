import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { api } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import { useSession } from '@/api/session';
import { useCategorias } from '@/hooks/queries';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/controls';
import { ErrorState, InlineAlert, Skeleton } from '@/components/ui/feedback';
import { AppText } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { parseReaisToCentavos } from '@/lib/format';
import { setMonitoredCategories } from '@/lib/preferences';
import { colors, spacing } from '@/theme/tokens';

export default function OnboardingScreen() {
  const router = useRouter();
  const { completeOnboarding } = useSession();
  const categoriasQuery = useCategorias();

  const [step, setStep] = useState(0);
  const [renda, setRenda] = useState('');
  const [selecionadas, setSelecionadas] = useState<number[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rendaError, setRendaError] = useState<string | null>(null);

  const rendaCentavos = parseReaisToCentavos(renda);

  function toggleCategoria(id: number) {
    setSelecionadas((atual) =>
      atual.includes(id) ? atual.filter((item) => item !== id) : [...atual, id],
    );
  }

  async function concluir(informarRenda: boolean) {
    setSubmitting(true);
    setError(null);
    try {
      await api.updateRenda(informarRenda ? rendaCentavos : null);
      if (selecionadas.length > 0) {
        await setMonitoredCategories(selecionadas);
      }
      await completeOnboarding();
      router.replace('/conectar-banco');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  function handleStepRenda() {
    if (renda.trim() && (rendaCentavos == null || rendaCentavos < 0)) {
      setRendaError('Valor inválido');
      return;
    }
    setRendaError(null);
    setStep(1);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <View style={styles.progressRow} accessibilityLabel={`Passo ${step + 1} de 2`}>
            <View style={[styles.dot, styles.dotActive]} />
            <View style={[styles.dot, step >= 1 && styles.dotActive]} />
          </View>

          {error ? <InlineAlert variant="danger" title="Não deu para salvar" description={error} /> : null}

          {step === 0 ? (
            <>
              <View style={styles.heading}>
                <AppText variant="title">Sua renda do mês</AppText>
                <AppText variant="body" color="inkSecondary">
                  É com ela que calculamos o que ainda sobra. Você pode mudar depois nas configurações.
                </AppText>
              </View>

              <TextField
                label="Renda mensal"
                value={renda}
                onChangeText={setRenda}
                keyboardType="numeric"
                placeholder="0,00"
                prefix="R$"
                error={rendaError}
                hint="Some salário e entradas fixas do mês"
              />

              <View style={styles.actions}>
                <Button title="Continuar" onPress={handleStepRenda} disabled={rendaCentavos == null} />
                <Button
                  title="Agora não"
                  variant="ghost"
                  loading={submitting}
                  onPress={() => concluir(false)}
                />
              </View>
            </>
          ) : (
            <>
              <View style={styles.heading}>
                <AppText variant="title">O que você quer acompanhar</AppText>
                <AppText variant="body" color="inkSecondary">
                  Escolha as categorias que fazem sentido agora. Dá para ajustar depois.
                </AppText>
              </View>

              {categoriasQuery.isLoading ? (
                <View style={styles.chips}>
                  <Skeleton width={110} height={40} rounded={8} />
                  <Skeleton width={140} height={40} rounded={8} />
                  <Skeleton width={90} height={40} rounded={8} />
                </View>
              ) : categoriasQuery.isError ? (
                <ErrorState message={errorMessage(categoriasQuery.error)} onRetry={() => categoriasQuery.refetch()} />
              ) : (
                <View style={styles.chips}>
                  {(categoriasQuery.data ?? [])
                    .filter((categoria) => !categoria.is_sistema)
                    .map((categoria) => (
                      <Chip
                        key={categoria.id}
                        label={categoria.nome}
                        selected={selecionadas.includes(categoria.id)}
                        onPress={() => toggleCategoria(categoria.id)}
                      />
                    ))}
                </View>
              )}

              <View style={styles.actions}>
                <Button title="Concluir" onPress={() => concluir(true)} loading={submitting} />
                <Button title="Voltar" variant="ghost" onPress={() => setStep(0)} />
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    gap: spacing.xl,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xxl,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  progressRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  dot: {
    width: 28,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.surfaceSunken,
  },
  dotActive: {
    backgroundColor: colors.accent,
  },
  heading: {
    gap: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  actions: {
    gap: spacing.sm,
    marginTop: 'auto',
  },
});
