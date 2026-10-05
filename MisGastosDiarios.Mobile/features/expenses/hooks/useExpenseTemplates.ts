import { createPersistedCache } from '@/lib/persistedCache'
import { CreateExpenseTemplateDto, ExpenseTemplate, expenseTemplatesApi } from '../api/expenseTemplatesApi'

// Persistida como las categorías: las plantillas tienen que estar listas apenas se abre el alta,
// que es lo primero que aparece al abrir la app.
const templatesCache = createPersistedCache<ExpenseTemplate[]>(
  'cache:expense-templates',
  expenseTemplatesApi.getTemplates,
  [],
)

export function useExpenseTemplates() {
  const templates = templatesCache.useData()

  async function createTemplate(dto: CreateExpenseTemplateDto) {
    await expenseTemplatesApi.createTemplate(dto)
    templatesCache.refetchAfterChange()
  }

  async function deleteTemplate(id: number) {
    await expenseTemplatesApi.deleteTemplate(id)
    templatesCache.refetchAfterChange()
  }

  return { templates, createTemplate, deleteTemplate }
}
