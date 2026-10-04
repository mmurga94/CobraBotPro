import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import Purchases from 'react-native-purchases';
import { useAuth } from '@/features/auth/AuthContext';
import { setPaymentRequiredHandler } from '@/lib/apiClient';
import { useSubscriptionSync } from './hooks/useSubscriptionSync';

type SubscriptionContextValue = {
  isActive: boolean | null;
  firstSyncDone: boolean;
  refresh: () => Promise<boolean | null>;
};

// Debe coincidir con el identifier del entitlement en RevenueCat y en el backend
// (appsettings → RevenueCat:EntitlementIdentifier).
const PREMIUM_ENTITLEMENT_ID = 'Mis Gastos Diarios Premium';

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
      let sdkHasEntitlement = false;
      try {
        const { customerInfo } = await Purchases.logIn(userId);
        sdkHasEntitlement = customerInfo.entitlements.active[PREMIUM_ENTITLEMENT_ID] !== undefined;
      } catch (e) {
        console.warn('[subscription] Purchases.logIn failed', e);
      }
      if (cancelled) return;

      let res = await sync({ force: true });

      // Caso "compra anónima → signup": RevenueCat (cliente) ya reconoce la suscripción,
      // pero el backend puede tardar un instante en reflejarla al consultar /subscribers/{userId}.
      // Reintentamos para no dejar al usuario varado en el paywall ya logueado. Si el SDK NO
      // reconoce el entitlement, no reintentamos (login normal sin suscripción → paywall rápido).
      let attempts = 0;
      while (sdkHasEntitlement && !res?.isActive && attempts < 4 && !cancelled) {
        await new Promise(resolve => setTimeout(resolve, 2000));
        res = await sync({ force: true });
        attempts++;
      }

      if (cancelled) return;
      setIsActive(res?.isActive ?? false);
      setFirstSyncDone(true);
    })();

    return () => { cancelled = true; };
  }, [session?.user?.id, sync]);

  // Un 402 del backend significa "sin suscripción activa": marcamos inactivo para que el
  // guard de _layout redirija al paywall.
  useEffect(() => {
    setPaymentRequiredHandler(() => setIsActive(false));
    return () => setPaymentRequiredHandler(null);
  }, []);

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
