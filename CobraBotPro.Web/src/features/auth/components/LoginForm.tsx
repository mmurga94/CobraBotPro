import { useState } from 'react'
import { Button } from '../../../shared/components/ui/button'
import { Input } from '../../../shared/components/ui/input'
import { Label } from '../../../shared/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../shared/components/ui/card'
import { useAuth } from '../hooks/useAuth'
import type { LoginCredentials } from '../types/authTypes'

interface LoginFormProps {
  onSuccess?: () => void
  onSwitchToSignUp?: () => void
}

export const LoginForm = ({ onSuccess, onSwitchToSignUp }: LoginFormProps) => {
  const { signIn, loading, error, clearError } = useAuth()
  const [credentials, setCredentials] = useState<LoginCredentials>({
    email: '',
    password: ''
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      await signIn(credentials)
      onSuccess?.()
    } catch {
      // Error is handled by the hook
    }
  }

  const handleInputChange = (field: keyof LoginCredentials) => (e: React.ChangeEvent<HTMLInputElement>) => {
    clearError()
    setCredentials(prev => ({
      ...prev,
      [field]: e.target.value
    }))
  }

  return (
    <Card className="w-full max-w-md bg-gray-800/90 border-gray-700 shadow-2xl">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl font-bold text-white">Iniciar sesión</CardTitle>
        <CardDescription className="text-gray-400">
          Ingresa tu email y contraseña para acceder a CobraBotPro
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email" className="text-gray-300">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="tu@email.com"
              value={credentials.email}
              onChange={handleInputChange('email')}
              required
              disabled={loading}
              className="bg-gray-700 border-gray-600 text-white placeholder:text-gray-400"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password" className="text-gray-300">Contraseña</Label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              value={credentials.password}
              onChange={handleInputChange('password')}
              required
              disabled={loading}
              className="bg-gray-700 border-gray-600 text-white placeholder:text-gray-400"
            />
          </div>

          {error && (
            <div className="text-sm text-red-600 bg-red-50 p-3 rounded-md">
              {error}
            </div>
          )}

          <Button
            type="submit"
            className="w-full bg-gradient-to-r from-yellow-400 to-orange-500 text-black font-semibold hover:from-yellow-500 hover:to-orange-600"
            disabled={loading || !credentials.email || !credentials.password}
          >
            {loading ? 'Iniciando sesión...' : 'Iniciar sesión'}
          </Button>

          {onSwitchToSignUp && (
            <div className="text-center text-sm">
              <span className="text-gray-400">¿No tienes cuenta? </span>
              <button
                type="button"
                onClick={onSwitchToSignUp}
                className="text-yellow-400 hover:text-yellow-300 hover:underline"
                disabled={loading}
              >
                Crear cuenta
              </button>
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  )
}