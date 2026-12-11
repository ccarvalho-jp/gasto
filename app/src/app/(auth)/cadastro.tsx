import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { api } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import { useSession } from '@/api/session';
import { Button, IconButton } from '@/components/ui/button';
import { InlineAlert } from '@/components/ui/feedback';
import { AppText } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { colors, spacing } from '@/theme/tokens';

interface Erros {
  nome?: string;
  email?: string;
  senha?: string;
  confirmacao?: string;
}

export default function CadastroScreen() {
  const router = useRouter();
  const { signIn } = useSession();

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [erros, setErros] = useState<Erros>({});

  async function handleSubmit() {
    const next: Erros = {};
    if (nome.trim().length < 2) next.nome = 'Informe seu nome';
    if (!email.trim()) next.email = 'Informe seu e-mail';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'E-mail inválido';
    if (senha.length < 8) next.senha = 'Use ao menos 8 caracteres';
    if (confirmacao !== senha) next.confirmacao = 'As senhas não conferem';
    setErros(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    setError(null);
    try {
      const resposta = await api.register({
        nome: nome.trim(),
        email: email.trim().toLowerCase(),
        senha,
        senha_confirmation: confirmacao,
      });
      await signIn(resposta.token, resposta.user);
      // Guard + âncora levam ao onboarding (renda não informada).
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
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <View style={styles.topBar}>
            <IconButton name="arrow-left" accessibilityLabel="Voltar" onPress={() => router.back()} />
          </View>

          <View style={styles.heading}>
            <AppText variant="title">Criar conta</AppText>
            <AppText variant="body" color="inkSecondary">
              Leva um minuto. Depois você conecta um banco e vê o mês inteiro.
            </AppText>
          </View>

          {error ? (
            <InlineAlert variant="danger" title="Não foi possível criar a conta" description={error} />
          ) : null}

          <View style={styles.form}>
            <TextField
              label="Nome"
              value={nome}
              onChangeText={setNome}
              autoComplete="name"
              textContentType="name"
              placeholder="Como você quer ser chamado"
              error={erros.nome}
            />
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
            />
            <TextField
              label="Senha"
              value={senha}
              onChangeText={setSenha}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="password-new"
              textContentType="newPassword"
              placeholder="Ao menos 8 caracteres"
              error={erros.senha}
              hint="Mínimo de 8 caracteres"
            />
            <TextField
              label="Confirme a senha"
              value={confirmacao}
              onChangeText={setConfirmacao}
              secureTextEntry
              autoCapitalize="none"
              textContentType="newPassword"
              placeholder="Repita a senha"
              error={erros.confirmacao}
              onSubmitEditing={handleSubmit}
            />
          </View>

          <View style={styles.actions}>
            <Button title="Criar conta" onPress={handleSubmit} loading={submitting} />
            <Button title="Já tenho conta" onPress={() => router.replace('/login')} variant="ghost" />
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
    gap: spacing.xl,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  topBar: {
    flexDirection: 'row',
    marginLeft: -spacing.md,
  },
  heading: {
    gap: spacing.sm,
  },
  form: {
    gap: spacing.lg,
  },
  actions: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
});
