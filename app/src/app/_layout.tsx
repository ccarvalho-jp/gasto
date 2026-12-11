import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useFonts } from 'expo-font';
import { Fraunces_600SemiBold, Fraunces_700Bold } from '@expo-google-fonts/fraunces';
import {
  NunitoSans_400Regular,
  NunitoSans_500Medium,
  NunitoSans_600SemiBold,
  NunitoSans_700Bold,
} from '@expo-google-fonts/nunito-sans';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SessionProvider, useSession } from '@/api/session';
import { BootScreen } from '@/components/boot-screen';
import { AppQueryProvider } from '@/providers/query-provider';
import { colors } from '@/theme/tokens';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppQueryProvider>
          <SessionProvider>
            <RootNavigator />
          </SessionProvider>
        </AppQueryProvider>
        <StatusBar style="dark" />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function RootNavigator() {
  const { isLoading, token } = useSession();
  // No web as fontes vêm do <link> do Google Fonts (+html.tsx); no nativo, do bundle.
  const [fontsLoaded] = useFonts(
    Platform.OS === 'web'
      ? {}
      : {
          Fraunces_600SemiBold,
          Fraunces_700Bold,
          NunitoSans_400Regular,
          NunitoSans_500Medium,
          NunitoSans_600SemiBold,
          NunitoSans_700Bold,
        },
  );

  // Web: carrega Fraunces + Nunito Sans via Google Fonts em runtime (não bloqueia).
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    type Doc = {
      getElementById(id: string): unknown;
      createElement(tag: string): { id: string; rel: string; href: string };
      head: { appendChild(node: unknown): void };
    };
    const doc = (globalThis as { document?: Doc }).document;
    if (!doc || doc.getElementById('gasto-google-fonts')) return;
    const link = doc.createElement('link');
    link.id = 'gasto-google-fonts';
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Nunito+Sans:wght@400;500;600;700&display=swap';
    doc.head.appendChild(link);
  }, []);

  useEffect(() => {
    if (!isLoading) void SplashScreen.hideAsync();
  }, [isLoading]);

  if (isLoading) return <BootScreen />;
  // Só o nativo depende das fontes empacotadas; no web não bloqueia.
  if (Platform.OS !== 'web' && !fontsLoaded) return <BootScreen />;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.paper },
      }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={!token}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={!!token}>
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="conectar-banco" />
        <Stack.Screen name="(app)" />
        <Stack.Screen name="transacao/[id]" options={{ presentation: 'modal' }} />
      </Stack.Protected>
    </Stack>
  );
}
