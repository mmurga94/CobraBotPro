import { useCallback } from 'react';
import { apiClient } from '@/lib/apiClient';

const THROTTLE_MS = 15 * 60 * 1000;
let lastSyncAt = 0;
let inFlight: Promise<SyncRevenueCatResponse | null> | null = null;

export type SyncRevenueCatResponse = {
  isActive: boolean;
  expiresAt: string | null;
  productIdentifier: string | null;
  store: string | null;
};

export function useSubscriptionSync() {
  return useCallback(async (options?: { force?: boolean }): Promise<SyncRevenueCatResponse | null> => {
    const now = Date.now();
    if (!options?.force && now - lastSyncAt < THROTTLE_MS) return null;
    if (inFlight) return inFlight;

    inFlight = (async () => {
      try {
        const res = await apiClient.post<SyncRevenueCatResponse>('/subscription/sync-revenuecat', {});
        lastSyncAt = Date.now();
        console.log('[subscription] sync OK', res);
        return res;
      } catch (err) {
        console.error('[subscription] sync failed', err);
        return null;
      } finally {
        inFlight = null;
      }
    })();

    return inFlight;
  }, []);
}
