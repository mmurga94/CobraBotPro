import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { Button } from '../../../shared/components/ui/button'
import { useDeleteCategory } from '../hooks/useDeleteCategory'
import { EditCategoryDialog } from './EditCategoryDialog'
import type { ExpenseCategory } from '../types'

interface CategoryListItemProps {
  category: ExpenseCategory
}

export function CategoryListItem({ category }: CategoryListItemProps) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const { mutate: deleteCategory, isPending } = useDeleteCategory()

  const handleDelete = () => {
    if (confirmDelete) {
      deleteCategory(category.id)
    } else {
      setConfirmDelete(true)
    }
  }

  return (
    <>
      <div className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span
            className="w-4 h-4 rounded-full flex-shrink-0"
            style={{ backgroundColor: category.color }}
          />
          <span className="text-white font-medium">{category.name}</span>
          <span className="text-gray-500 text-xs">{category.color}</span>
        </div>

        <div className="flex items-center gap-2">
          {confirmDelete ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmDelete(false)}
                disabled={isPending}
                className="border-gray-600 text-gray-300 hover:bg-gray-700"
              >
                Cancelar
              </Button>
              <Button
                size="sm"
                onClick={handleDelete}
                disabled={isPending}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                {isPending ? 'Borrando...' : 'Confirmar'}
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
