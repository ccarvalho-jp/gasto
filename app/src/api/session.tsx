import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';

import { setAuthToken, setUnauthorizedHandler } from '@/api/client';
import { api } from '@/api/endpoints';
import { getStoredItem, setStoredItem } from '@/api/storage';
import type { Me, User } from '@/api/types';

const TOKEN_KEY = 'gasto.auth.token';
const ONBOARDING_KEY = 'gasto.onboarding.done';

interface SessionValue {
  token: string | null;
  user: Me | null;
  isLoading: boolean;
  onboardingDone: boolean;
  signIn: (token: string, user: User) => Promise<void>;
  signOut: () => Promise<void>;
  setUser: (user: Me) => void;
  completeOnboarding: () => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: PropsWithChildren) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUserState] = useState<Me | null>(null);
  const [isLoading, setLoading] = useState(true);
  const [onboardingDone, setOnboardingDone] = useState(false);

  const clearSession = useCallback(async () => {
    setAuthToken(null);
    setToken(null);
    setUserState(null);
    setOnboardingDone(false);
    await Promise.all([setStoredItem(TOKEN_KEY, null), setStoredItem(ONBOARDING_KEY, null)]);
  }, []);

  // Carrega o token salvo e hidrata o usuário (/me).
  useEffect(() => {
    let active = true;
    (async () => {
      const [storedToken, storedOnboarding] = await Promise.all([
        getStoredItem(TOKEN_KEY),
        getStoredItem(ONBOARDING_KEY),
      ]);
      if (!active) return;
      if (storedOnboarding === 'true') setOnboardingDone(true);
      if (!storedToken) {
        setLoading(false);
        return;
      }
      setAuthToken(storedToken);
      setToken(storedToken);
      try {
        const me = await api.me();
        if (!active) return;
        setUserState(me);
        if (me.renda_informada) setOnboardingDone(true);
      } catch {
        await clearSession();
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [clearSession]);

  // 401 em qualquer requisição encerra a sessão.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      void clearSession();
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  const signIn = useCallback(async (newToken: string, basicUser: User) => {
    setAuthToken(newToken);
    await setStoredItem(TOKEN_KEY, newToken);
    let me: Me;
    try {
      me = await api.me();
      if (me.renda_informada) setOnboardingDone(true);
    } catch {
      me = { ...basicUser, renda_mensal_centavos: null, renda_informada: false };
    }
    setUserState(me);
    // Só revela o token ao guard depois de conhecer a renda — evita pular ao onboarding por corrida.
    setToken(newToken);
  }, []);

  const signOut = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // logout local mesmo se a API falhar
    }
    await clearSession();
  }, [clearSession]);

  const completeOnboarding = useCallback(async () => {
    setOnboardingDone(true);
    await setStoredItem(ONBOARDING_KEY, 'true');
  }, []);

  const value = useMemo<SessionValue>(
    () => ({
      token,
      user,
      isLoading,
      onboardingDone,
      signIn,
      signOut,
      setUser: setUserState,
      completeOnboarding,
    }),
    [token, user, isLoading, onboardingDone, signIn, signOut, completeOnboarding],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession deve ser usado dentro de <SessionProvider>');
  return value;
}
