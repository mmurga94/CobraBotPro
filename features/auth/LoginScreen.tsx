import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { useState } from 'react'
import { useAuth } from './AuthContext'
import { ForgotPasswordModal } from './ForgotPasswordModal'

interface LoginScreenProps {
  initialMode?: 'login' | 'signup';
}

export function LoginScreen({ initialMode = 'login' }: LoginScreenProps) {
  const { signIn, signUp, loading, error, clearError } = useAuth()
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [forgotVisible, setForgotVisible] = useState(false)

  function handleEmailChange(text: string) {
    if (error) clearError()
    setEmail(text)
  }

  function handlePasswordChange(text: string) {
    if (error) clearError()
    setPassword(text)
  }

  function switchMode() {
    setMode(m => m === 'login' ? 'signup' : 'login')
    clearError()
    setSuccessMsg(null)
  }

  async function handleSubmit() {
    if (mode === 'login') {
      signIn({ email: email.trim(), password })
    } else {
      await signUp({ email: email.trim(), password })
      setSuccessMsg('Revisa tu email para confirmar tu cuenta.')
    }
  }

  const canSubmit = email.trim().length > 0 && password.length > 0 && !loading

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.inner}
      >
        <Text style={styles.title}>
          {mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
        </Text>

        <View style={styles.field}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={handleEmailChange}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="tu@email.com"
            placeholderTextColor="#9ca3af"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Contraseña</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={handlePasswordChange}
            secureTextEntry
            placeholder="••••••••"
            placeholderTextColor="#9ca3af"
          />
        </View>

        {mode === 'login' ? (
          <TouchableOpacity onPress={() => setForgotVisible(true)}>
            <Text style={styles.forgotText}>¿Olvidaste tu contraseña?</Text>
          </TouchableOpacity>
        ) : null}

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {successMsg ? <Text style={styles.success}>{successMsg}</Text> : null}

        <TouchableOpacity
          style={[styles.button, !canSubmit && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={!canSubmit}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>
              {mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={switchMode}>
          <Text style={styles.switchText}>
            {mode === 'login'
              ? '¿No tienes cuenta? Crear cuenta'
              : '¿Ya tienes cuenta? Iniciar sesión'}
          </Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>

      <ForgotPasswordModal
        visible={forgotVisible}
        onClose={() => setForgotVisible(false)}
        initialEmail={email.trim()}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  inner: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 32,
    color: '#111827',
  },
  field: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: '#111827',
  },
  error: {
    color: '#ef4444',
    fontSize: 14,
    marginBottom: 12,
  },
  success: {
    color: '#16a34a',
    fontSize: 14,
    marginBottom: 12,
    textAlign: 'center',
  },
  button: {
    backgroundColor: '#2563eb',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  switchText: {
    color: '#2563eb',
    textAlign: 'center',
    marginTop: 20,
    fontSize: 14,
  },
  forgotText: {
    color: '#2563eb',
    textAlign: 'right',
    fontSize: 13,
    marginBottom: 12,
    marginTop: -8,
  },
})
