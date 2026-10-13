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
  goal: 'onboarding:goal',
}

// Meta que el usuario elige al inicio del onboarding. Se usa para adaptar el copy de las
// pantallas siguientes.
export type OnboardingGoal = 'track' | 'month' | 'save'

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

  async getGoal(): Promise<OnboardingGoal | null> {
    return AsyncStorage.getItem(KEYS.goal) as Promise<OnboardingGoal | null>
  },
  async setGoal(goal: OnboardingGoal): Promise<void> {
    await AsyncStorage.setItem(KEYS.goal, goal)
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
    await AsyncStorage.multiRemove([KEYS.categories, KEYS.expenses, KEYS.currency, KEYS.currencyPending, KEYS.goal])
  },
}
