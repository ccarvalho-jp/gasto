import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { MOCK_MODE } from '@/api/client';
import { api } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import { useSession } from '@/api/session';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { InlineAlert } from '@/components/ui/feedback';
import { AppText } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { colors, radius, spacing } from '@/theme/tokens';

/** Mascote "pratinho" — sinal de marca acolhedor (vibe milky moo). */
function KitchenScene() {
  return (
    <View style={styles.scene} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.wash} />
      <View style={styles.plate}>
        <View style={styles.eyesRow}>
          <View style={styles.eye} />
          <View style={styles.eye} />
        </View>
        <View style={styles.smile} />
        <View style={[styles.blush, { left: 26 }]} />
        <View style={[styles.blush, { right: 26 }]} />
      </View>
      <View style={[styles.coin, { left: 30, top: 38 }]} />
      <View style={[styles.coinSmall, { right: 38, top: 64 }]} />
    </View>
  );
}

export default function LoginScreen() {
  const router = useRouter();
  const { signIn } = useSession();
  const { width } = useWindowDimensions();
  const wide = width >= 900;

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [erros, setErros] = useState<{ email?: string; senha?: string }>({});

  async function handleSubmit() {
    const next: { email?: string; senha?: string } = {};
    if (!email.trim()) next.email = 'Informe seu e-mail';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'E-mail inválido';
    if (!senha) next.senha = 'Informe sua senha';
    setErros(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    setError(null);
    try {
      const resposta = await api.login({ email: email.trim().toLowerCase(), senha });
      await signIn(resposta.token, resposta.user);
      // O guard de sessão troca para a rota correta automaticamente.
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scroll}>
          <View style={[styles.shell, wide && styles.shellWide]}>
            <View style={[styles.hero, wide && styles.heroWide]}>
              {wide ? <KitchenScene /> : null}
              <View style={styles.brand}>
                <AppText variant="display" color="ink">
                  Gastô
                </AppText>
                <AppText variant="heading" color="inkSecondary">
                  Que bom te ver.
                </AppText>
                <AppText variant="body" color="inkSecondary">
                  Entre pra ver quanto sobra este mês.
                </AppText>
              </View>
            </View>

            <View style={[styles.panel, wide && styles.panelWide]}>
              <Card style={styles.card}>
                {MOCK_MODE !== 'false' ? (
                  <InlineAlert
                    variant="info"
                    title="Modo de exemplo ativo"
                    description="Sem API no ar: use qualquer e-mail e senha para entrar."
                  />
                ) : null}

                {error ? (
                  <InlineAlert variant="danger" title="Não foi possível entrar" description={error} />
                ) : null}

                <View style={styles.form}>
                  <TextField
                    label="E-mail"
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    autoComplete="email"
                    keyboardType="email-address"
                    textContentType="emailAddress"
                    placeholder="voce@exemplo.com"
                    error={erros.email}
                    returnKeyType="next"
                  />
                  <TextField
                    label="Senha"
                    value={senha}
                    onChangeText={setSenha}
                    secureTextEntry
                    autoCapitalize="none"
                    autoComplete="password"
                    textContentType="password"
                    placeholder="Sua senha"
                    error={erros.senha}
                    returnKeyType="go"
                    onSubmitEditing={handleSubmit}
                  />
                </View>

                <View style={styles.actions}>
                  <Button title="Entrar" onPress={handleSubmit} loading={submitting} />
                  <Button title="Criar conta" onPress={() => router.push('/cadastro')} variant="ghost" />
                </View>
              </Card>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.huge,
  },
  shell: {
    width: '100%',
    maxWidth: 1100,
    alignSelf: 'center',
    gap: spacing.xxl,
  },
  shellWide: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.huge,
  },
  hero: {
    gap: spacing.xl,
  },
  heroWide: {
    flex: 1,
    alignItems: 'stretch',
  },
  brand: {
    gap: spacing.sm,
  },
  panel: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
  },
  panelWide: {
    flex: 1,
  },
  card: {
    gap: spacing.lg,
    padding: spacing.xxl,
    borderRadius: radius.card,
  },
  form: {
    gap: spacing.lg,
  },
  actions: {
    gap: spacing.sm,
  },
  // Mascote pratinho
  scene: {
    width: '100%',
    maxWidth: 440,
    aspectRatio: 1,
    borderRadius: 36,
    backgroundColor: colors.mintSoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    alignSelf: 'center',
  },
  wash: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: colors.accentSoft,
    bottom: -90,
    left: -70,
    opacity: 0.9,
  },
  plate: {
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyesRow: {
    flexDirection: 'row',
    gap: 30,
    marginBottom: 14,
  },
  eye: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.ink,
  },
  smile: {
    width: 60,
    height: 30,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    borderWidth: 5,
    borderTopWidth: 0,
    borderColor: colors.ink,
  },
  blush: {
    position: 'absolute',
    bottom: 58,
    width: 26,
    height: 16,
    borderRadius: 13,
    backgroundColor: colors.accent,
    opacity: 0.8,
  },
  coin: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.accent,
  },
  coinSmall: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.accentInk,
  },
});