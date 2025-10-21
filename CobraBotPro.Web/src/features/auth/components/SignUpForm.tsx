import { useState } from 'react'
import { Button } from '../../../shared/components/ui/button'
import { Input } from '../../../shared/components/ui/input'
import { Label } from '../../../shared/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../shared/components/ui/card'
import { useAuth } from '../hooks/useAuth'
import type { SignUpCredentials } from '../types/authTypes'

interface SignUpFormProps {
  onSuccess?: () => void
  onSwitchToLogin?: () => void
}

export const SignUpForm = ({ onSuccess, onSwitchToLogin }: SignUpFormProps) => {
  const { signUp, loading, error, clearError } = useAuth()
  const [credentials, setCredentials] = useState<SignUpCredentials>({
    email: '',
    password: '',
    firstName: '',
    lastName: ''
  })
  const [confirmPassword, setConfirmPassword] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (credentials.password !== confirmPassword) {
      // This should be handled with proper form validation
      return
    }
    
    try {
      await signUp(credentials)
      onSuccess?.()
    } catch {
      // Error is handled by the hook
    }
  }

  const handleInputChange = (field: keyof SignUpCredentials) => (e: React.ChangeEvent<HTMLInputElement>) => {
    clearError()
    setCredentials(prev => ({
      ...prev,
      [field]: e.target.value
    }))
  }

  const passwordsMatch = credentials.password === confirmPassword
  const isFormValid = credentials.email && credentials.password && confirmPassword && passwordsMatch

  return (
    <Card className="w-full max-w-md bg-gray-800/90 border-gray-700 shadow-2xl">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl font-bold text-white">Crear cuenta</CardTitle>
        <CardDescription className="text-gray-400">
          Regístrate para comenzar a usar CobraBotPro
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="firstName" className="text-gray-300">Nombre</Label>
              <Input
                id="firstName"
                type="text"
                placeholder="Juan"
                value={credentials.firstName || ''}
                onChange={handleInputChange('firstName')}
                disabled={loading}
                className="bg-gray-700 border-gray-600 text-white placeholder:text-gray-400"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="lastName" className="text-gray-300">Apellido</Label>
              <Input
                id="lastName"
                type="text"
                placeholder="Pérez"
                value={credentials.lastName || ''}
                onChange={handleInputChange('lastName')}
                disabled={loading}
                className="bg-gray-700 border-gray-600 text-white placeholder:text-gray-400"
              />
            </div>
          </div>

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

          <div className="space-y-2">
            <Label htmlFor="confirmPassword" className="text-gray-300">Confirmar contraseña</Label>
            <Input
              id="confirmPassword"
              type="password"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => {
                clearError()
                setConfirmPassword(e.target.value)
              }}
              required
              disabled={loading}
              className="bg-gray-700 border-gray-600 text-white placeholder:text-gray-400"
            />
            {confirmPassword && !passwordsMatch && (
              <p className="text-xs text-red-400">Las contraseñas no coinciden</p>
            )}
          </div>

          {error && (
            <div className="text-sm text-red-600 bg-red-50 p-3 rounded-md">
              {error}
            </div>
          )}

          <Button
            type="submit"
            className="w-full bg-gradient-to-r from-yellow-400 to-orange-500 text-black font-semibold hover:from-yellow-500 hover:to-orange-600"
            disabled={loading || !isFormValid}
          >
            {loading ? 'Creando cuenta...' : 'Crear cuenta'}
          </Button>

          {onSwitchToLogin && (
            <div className="text-center text-sm">
              <span className="text-gray-400">¿Ya tienes cuenta? </span>
              <button
                type="button"
                onClick={onSwitchToLogin}
                className="text-yellow-400 hover:text-yellow-300 hover:underline"
                disabled={loading}
              >
                Iniciar sesión
              </button>
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  )
}