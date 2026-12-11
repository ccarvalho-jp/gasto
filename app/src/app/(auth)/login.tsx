import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { MOCK_MODE } from '@/api/client';
import { api } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import { useSession } from '@/api/session';
import { Button } from '@/components/ui/button';
import { InlineAlert } from '@/components/ui/feedback';
import { AppText } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { colors, spacing } from '@/theme/tokens';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn } = useSession();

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
          contentContainerStyle={styles.content}>
          <View style={styles.brand}>
            <AppText variant="display">Gastô</AppText>
            <AppText variant="body" color="inkSecondary">
              Quanto ainda posso gastar este mês? Entre para ver.
            </AppText>
          </View>

          {MOCK_MODE !== 'false' ? (
            <InlineAlert
              variant="info"
              title="Modo de exemplo ativo"
              description="Sem API no ar: use qualquer e-mail e senha para entrar."
            />
          ) : null}

          {error ? <InlineAlert variant="danger" title="Não foi possível entrar" description={error} /> : null}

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
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: spacing.xl,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xxxl,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  brand: {
    gap: spacing.sm,
  },
  form: {
    gap: spacing.lg,
  },
  actions: {
    gap: spacing.sm,
  },
});
