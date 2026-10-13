import AsyncStorage from '@react-native-async-storage/async-storage'
import { ExpenseCategory } from '@/features/expenses/api/expenseCategoriesApi'

// Cache local del onboarding. La moneda (y la meta, que usa el paywall) viven acá hasta que el
// usuario paga y crea su cuenta; recién entonces la moneda se guarda en el backend (ver
// useFlushOnboardingData). Las categorías y gastos los guardaba la demo real de versiones
// anteriores: si quedaron, se suben igual.

const KEYS = {
  categories: 'onboarding:categories',
  expenses: 'onboarding:expenses',
  currency: 'onboarding:currency',
  // Marca que la moneda falta subirla. Sin ella, una moneda que quedó de versiones anteriores
  // (que no la subían si no había gastos) no pisa la que el usuario haya cambiado desde entonces.
  currencyPending: 'onboarding:currencyPending',
  // Una sola meta, de versiones anteriores (antes era de selección única).
  goal: 'onboarding:goal',
  goals: 'onboarding:goals',
  // Bancos y billeteras elegidos cuyos avisos ya lee Cerdito (por nombre): el paywall los nombra.
  banks: 'onboarding:banks',
}

// Metas que el usuario elige al inicio del onboarding (varias). Adaptan el copy de "Tu mes" y del
// paywall.
export type OnboardingGoal = 'auto' | 'track' | 'month' | 'save'

// Gasto categorizado durante el onboarding. `categoryLocalId` referencia el id sintético
// (negativo) de una categoría cacheada en `categories`.
export type OnboardingExpense = {
  description: string
  amount: number
  date: string
  currency: string
  categoryLocalId: number | null
}

export const onboardingStorage = {
  async getCategories(): Promise<ExpenseCategory[]> {
    const raw = await AsyncStorage.getItem(KEYS.categories)
    return raw ? JSON.parse(raw) : []
  },

  async getExpenses(): Promise<OnboardingExpense[]> {
    const raw = await AsyncStorage.getItem(KEYS.expenses)
    return raw ? JSON.parse(raw) : []
  },

  async getCurrency(): Promise<string | null> {
    return AsyncStorage.getItem(KEYS.currency)
  },
  async setCurrency(currency: string): Promise<void> {
    await AsyncStorage.multiSet([[KEYS.currency, currency], [KEYS.currencyPending, '1']])
  },

  async getGoals(): Promise<OnboardingGoal[]> {
    const [raw, legacy] = await Promise.all([AsyncStorage.getItem(KEYS.goals), AsyncStorage.getItem(KEYS.goal)])
    if (raw) return JSON.parse(raw)
    return legacy ? [legacy as OnboardingGoal] : []
  },
  async setGoals(goals: OnboardingGoal[]): Promise<void> {
    await AsyncStorage.setItem(KEYS.goals, JSON.stringify(goals))
  },

  async getBanks(): Promise<string[]> {
    const raw = await AsyncStorage.getItem(KEYS.banks)
    return raw ? JSON.parse(raw) : []
  },
  async setBanks(banks: string[]): Promise<void> {
    await AsyncStorage.setItem(KEYS.banks, JSON.stringify(banks))
  },

  async hasPending(): Promise<boolean> {
    const [cats, exps, currencyPending] = await Promise.all([
      AsyncStorage.getItem(KEYS.categories),
      AsyncStorage.getItem(KEYS.expenses),
      AsyncStorage.getItem(KEYS.currencyPending),
    ])
    return !!cats || !!exps || !!currencyPending
  },

  // Limpia los datos pendientes tras persistirlos. NO toca el flag `seen`.
  async clearPending(): Promise<void> {
    await AsyncStorage.multiRemove([
      KEYS.categories, KEYS.expenses, KEYS.currency, KEYS.currencyPending, KEYS.goal, KEYS.goals, KEYS.banks,
    ])
  },
}
