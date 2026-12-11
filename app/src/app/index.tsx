import { Redirect } from 'expo-router';

import { useSession } from '@/api/session';
import { BootScreen } from '@/components/boot-screen';

/**
 * Âncora do app: decide para onde apontar conforme sessão e onboarding.
 * Sem token -> login. Com token e sem renda/onboarding -> onboarding.
 * Caso contrário -> dashboard.
 */
export default function Index() {
  const { isLoading, token, onboardingDone } = useSession();

  if (isLoading) return <BootScreen />;
  if (!token) return <Redirect href="/login" />;
  if (!onboardingDone) return <Redirect href="/onboarding" />;
  return <Redirect href="/dashboard" />;
}
