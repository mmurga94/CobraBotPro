import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { Button } from '../../../shared/components/ui/button'
import { useDeleteCategory } from '../hooks/useDeleteCategory'
import { useUpdateCategory } from '../hooks/useUpdateCategory'
import { EditCategoryDialog } from './EditCategoryDialog'
import type { ExpenseCategory, ExpenseSuperCategory } from '../types'

interface CategoryListItemProps {
  category: ExpenseCategory
  superCategories: ExpenseSuperCategory[]
}

export function CategoryListItem({ category, superCategories }: CategoryListItemProps) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const { mutate: deleteCategory, isPending: isDeleting } = useDeleteCategory()
  const { mutate: updateCategory, isPending: isUpdating } = useUpdateCategory()

  const handleDelete = () => {
    if (confirmDelete) {
      deleteCategory(category.id)
    } else {
      setConfirmDelete(true)
    }
  }

  const handleSuperCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value
    updateCategory({
      id: category.id,
      name: category.name,
      color: category.color,
      superCategoryId: value === '' ? null : Number(value),
    })
  }

  return (
    <>
      <div className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <span
            className="w-4 h-4 rounded-full flex-shrink-0"
            style={{ backgroundColor: category.color }}
          />
          <span className="text-white font-medium truncate">{category.name}</span>
          <span className="text-gray-500 text-xs hidden sm:block">{category.color}</span>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={category.superCategoryId ?? ''}
            onChange={handleSuperCategoryChange}
            disabled={isUpdating}
            className="bg-gray-700 border border-gray-600 text-gray-300 text-xs rounded px-2 py-1 focus:outline-none focus:border-indigo-500 disabled:opacity-50"
          >
            <option value="">Sin grupo</option>
            {superCategories.map(s => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>

          {confirmDelete ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmDelete(false)}
                disabled={isDeleting}
                className="border-gray-600 text-gray-300 hover:bg-gray-700"
              >
                Cancelar
              </Button>
              <Button
                size="sm"
                onClick={handleDelete}
                disabled={isDeleting}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                {isDeleting ? 'Borrando...' : 'Confirmar'}
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setEditOpen(true)}
                className="text-gray-400 hover:text-white"
              >
                <Pencil className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleDelete}
                className="text-gray-400 hover:text-red-400"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </>
          )}
        </div>
      </div>

      <EditCategoryDialog category={category} open={editOpen} onOpenChange={setEditOpen} />
    </>
  )
}
