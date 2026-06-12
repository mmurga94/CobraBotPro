import AsyncStorage from '@react-native-async-storage/async-storage'
import { ExpenseCategory } from '@/features/expenses/api/expenseCategoriesApi'

// Cache local del onboarding. Todo lo que el usuario hace en el onboarding (categorías que
// crea + gastos que importa/categoriza + moneda) vive acá hasta que paga y crea su cuenta;
// recién entonces se persiste en el backend (ver AuthContext).

const KEYS = {
  categories: 'onboarding:categories',
  expenses: 'onboarding:expenses',
  currency: 'onboarding:currency',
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
  async setCategories(categories: ExpenseCategory[]): Promise<void> {
    await AsyncStorage.setItem(KEYS.categories, JSON.stringify(categories))
  },

  async getExpenses(): Promise<OnboardingExpense[]> {
    const raw = await AsyncStorage.getItem(KEYS.expenses)
    return raw ? JSON.parse(raw) : []
  },
  async setExpenses(expenses: OnboardingExpense[]): Promise<void> {
    await AsyncStorage.setItem(KEYS.expenses, JSON.stringify(expenses))
  },

  async getCurrency(): Promise<string | null> {
    return AsyncStorage.getItem(KEYS.currency)
  },
  async setCurrency(currency: string): Promise<void> {
    await AsyncStorage.setItem(KEYS.currency, currency)
  },

  async getGoal(): Promise<OnboardingGoal | null> {
    return AsyncStorage.getItem(KEYS.goal) as Promise<OnboardingGoal | null>
  },
  async setGoal(goal: OnboardingGoal): Promise<void> {
    await AsyncStorage.setItem(KEYS.goal, goal)
  },

  async hasPending(): Promise<boolean> {
    const [cats, exps] = await Promise.all([
      AsyncStorage.getItem(KEYS.categories),
      AsyncStorage.getItem(KEYS.expenses),
    ])
    return !!cats || !!exps
  },

  // Limpia los datos pendientes tras persistirlos. NO toca el flag `seen`.
  async clearPending(): Promise<void> {
    await AsyncStorage.multiRemove([KEYS.categories, KEYS.expenses, KEYS.currency, KEYS.goal])
  },
}
