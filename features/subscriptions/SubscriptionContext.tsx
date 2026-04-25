import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import Purchases from 'react-native-purchases';
import { useAuth } from '@/features/auth/AuthContext';
import { useSubscriptionSync } from './hooks/useSubscriptionSync';

type SubscriptionContextValue = {
  isActive: boolean | null;
  firstSyncDone: boolean;
  refresh: () => Promise<boolean | null>;
};

const SubscriptionContext = createContext<SubscriptionContextValue | null>(null);

export function SubscriptionProvider({ children }: { children: React.ReactNode }) {
  const { session } = useAuth();
  const sync = useSubscriptionSync();

  const [isActive, setIsActive] = useState<boolean | null>(null);
  const [firstSyncDone, setFirstSyncDone] = useState(false);
  const previousUserIdRef = useRef<string | null>(null);

  const refresh = useCallback(async (): Promise<boolean | null> => {
    const res = await sync({ force: true });
    if (res === null) return null;
    setIsActive(res.isActive);
    return res.isActive;
  }, [sync]);

  useEffect(() => {
    const userId = session?.user?.id ?? null;
    const previousUserId = previousUserIdRef.current;

    if (previousUserId && !userId) {
      Purchases.logOut().catch((e) => console.warn('[subscription] Purchases.logOut failed', e));
    }

    previousUserIdRef.current = userId;

    if (!userId) {
      setFirstSyncDone(false);
      setIsActive(null);
      return;
    }

    setFirstSyncDone(false);
    setIsActive(null);
    let cancelled = false;

    (async () => {
      try {
        await Purchases.logIn(userId);
      } catch (e) {
        console.warn('[subscription] Purchases.logIn failed', e);
      }
      if (cancelled) return;
      const res = await sync({ force: true });
      if (cancelled) return;
      setIsActive(res?.isActive ?? false);
      setFirstSyncDone(true);
    })();

    return () => { cancelled = true; };
  }, [session?.user?.id, sync]);

  useEffect(() => {
    if (!session?.user?.id) return;
    const sub = AppState.addEventListener('change', async (state) => {
      if (state !== 'active') return;
      const res = await sync();
      if (res) setIsActive(res.isActive);
    });
    return () => sub.remove();
  }, [session?.user?.id, sync]);

  return (
    <SubscriptionContext.Provider value={{ isActive, firstSyncDone, refresh }}>
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscription() {
  const ctx = useContext(SubscriptionContext);
  if (!ctx) throw new Error('useSubscription must be used within SubscriptionProvider');
  return ctx;
}
