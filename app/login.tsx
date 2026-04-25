import { useLocalSearchParams } from 'expo-router';
import { LoginScreen } from '@/features/auth/LoginScreen';

export default function LoginPage() {
  const { mode } = useLocalSearchParams<{ mode?: 'login' | 'signup' }>();
  return <LoginScreen initialMode={mode === 'signup' ? 'signup' : 'login'} />;
}
