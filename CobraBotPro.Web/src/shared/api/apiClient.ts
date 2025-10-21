import { supabase } from './supabaseClient'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

interface ApiClientOptions {
  headers?: Record<string, string>
  body?: unknown
  method?: string
}

class ApiClient {
  private async getAuthHeaders(): Promise<Record<string, string>> {
    const { data: { session } } = await supabase.auth.getSession()

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    }

    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`
    }

    return headers
  }

  async request<T>(endpoint: string, options: ApiClientOptions = {}): Promise<T> {
    const { headers: customHeaders = {}, body, method = 'GET' } = options

    const authHeaders = await this.getAuthHeaders()
    const headers = { ...authHeaders, ...customHeaders }

    const config: RequestInit = {
      method,
      headers,
    }

    if (body && method !== 'GET') {
      config.body = body instanceof FormData ? body : JSON.stringify(body)
      if (!(body instanceof FormData)) {
        headers['Content-Type'] = 'application/json'
      } else {
        // Remove Content-Type for FormData to let browser set it with boundary
        delete headers['Content-Type']
      }
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, config)
    if (!response.ok) {
      let errorMessage = `Error: ${response.status}`

      try {
        const errorData = await response.json()
        errorMessage = errorData.error || errorData.message || errorMessage
      } catch {
        // Si no se puede parsear JSON, mantener mensaje genérico
      }

      throw new Error(errorMessage)
    }

    // Manejar respuestas sin contenido (204 No Content)
    if (response.status === 204 || response.headers.get('content-length') === '0') {
      return undefined as T
    }

    // Verificar si la respuesta tiene contenido JSON
    const contentType = response.headers.get('content-type')
    if (contentType && contentType.includes('application/json')) {
      return response.json()
    }

    return undefined as T
  }

  async get<T>(endpoint: string, headers?: Record<string, string>): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET', headers })
  }

  async post<T>(endpoint: string, body?: unknown, headers?: Record<string, string>): Promise<T> {
    return this.request<T>(endpoint, { method: 'POST', body, headers })
  }

  async put<T>(endpoint: string, body?: unknown, headers?: Record<string, string>): Promise<T> {
    return this.request<T>(endpoint, { method: 'PUT', body, headers })
  }

  async delete<T>(endpoint: string, headers?: Record<string, string>): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE', headers })
  }
}

export const apiClient = new ApiClient()