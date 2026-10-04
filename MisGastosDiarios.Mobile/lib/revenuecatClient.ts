import Purchases from 'react-native-purchases';
import { Platform } from 'react-native';

export function initRevenueCat() {
  const apiKey = Platform.select({
    ios: process.env.EXPO_PUBLIC_REVENUECAT_API_KEY_IOS ?? '',
    android: process.env.EXPO_PUBLIC_REVENUECAT_API_KEY_ANDROID ?? '',
  }) ?? '';

  if (!apiKey) return;
  Purchases.configure({ apiKey });
}
