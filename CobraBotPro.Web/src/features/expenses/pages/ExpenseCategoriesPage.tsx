import { useState } from 'react'
import { Tag } from 'lucide-react'
import { Button } from '../../../shared/components/ui/button'
import { useCategories } from '../hooks/useCategories'
import { CategoryListItem } from '../components/CategoryListItem'
import { CreateCategoryDialog } from '../components/CreateCategoryDialog'

export function ExpenseCategoriesPage() {
  const { data: categories = [], isLoading } = useCategories()
  const [createOpen, setCreateOpen] = useState(false)

  return (
    <div className="p-4 sm:p-6 pt-16 md:pt-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Tag className="w-6 h-6 text-yellow-400" />
          <h1 className="text-2xl font-bold text-white">Categorías de Gastos</h1>
        </div>
        <Button
          onClick={() => setCreateOpen(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white"
        >
          Nueva Categoría
        </Button>
      </div>

      {isLoading ? (
        <p className="text-gray-400 text-center py-8">Cargando...</p>
      ) : categories.length === 0 ? (
        <div className="text-center py-16">
          <Tag className="w-12 h-12 text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400 text-lg">No hay categorías aún</p>
          <p className="text-gray-500 text-sm mt-1">Crea una categoría para organizar tus gastos</p>
        </div>
      ) : (
        <div className="space-y-3">
          {categories.map((category) => (
            <CategoryListItem key={category.id} category={category} />
          ))}
        </div>
      )}

      <CreateCategoryDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  )
}
