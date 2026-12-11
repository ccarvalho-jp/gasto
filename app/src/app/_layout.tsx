import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useFonts } from 'expo-font';
import { Outfit_600SemiBold, Outfit_700Bold } from '@expo-google-fonts/outfit';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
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
          Outfit_600SemiBold,
          Outfit_700Bold,
          Inter_400Regular,
          Inter_500Medium,
          Inter_600SemiBold,
        },
  );

  // Web: carrega Fraunces + Nunito Sans via Google Fonts em runtime (não bloqueia).
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    type El = { id: string; rel: string; href: string; textContent: string };
    type Doc = {
      getElementById(id: string): unknown;
      createElement(tag: string): El;
      head: { appendChild(node: unknown): void };
    };
    const doc = (globalThis as { document?: Doc }).document;
    if (!doc) return;
    if (!doc.getElementById('gasto-google-fonts')) {
      const link = doc.createElement('link');
      link.id = 'gasto-google-fonts';
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap';
      doc.head.appendChild(link);
    }
    // Remove o anel/outline preto padrão do navegador nos campos; o foco fica
    // visível pela borda terracota do componente TextField.
    if (!doc.getElementById('gasto-web-styles')) {
      const reset = doc.createElement('style');
      reset.id = 'gasto-web-styles';
      reset.textContent =
        'input,textarea,select{outline:none!important}input:focus,textarea:focus,select:focus{outline:none!important}';
      doc.head.appendChild(reset);
    }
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
