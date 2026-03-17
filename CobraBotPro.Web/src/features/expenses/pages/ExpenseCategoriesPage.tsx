import { useState } from 'react'
import { Tag, ChevronDown, ChevronRight, Pencil, Trash2, Layers } from 'lucide-react'
import { Button } from '../../../shared/components/ui/button'
import { useCategories } from '../hooks/useCategories'
import { useExpenseSuperCategories } from '../hooks/useExpenseSuperCategories'
import { useDeleteSuperCategory } from '../hooks/useDeleteSuperCategory'
import { CategoryListItem } from '../components/CategoryListItem'
import { CreateCategoryDialog } from '../components/CreateCategoryDialog'
import { CreateSuperCategoryDialog } from '../components/CreateSuperCategoryDialog'
import { EditSuperCategoryDialog } from '../components/EditSuperCategoryDialog'
import type { ExpenseSuperCategory } from '../types'

function SuperCategorySection({ superCategory }: { superCategory: ExpenseSuperCategory }) {
  const [expanded, setExpanded] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const { mutate: deleteSuperCategory, isPending } = useDeleteSuperCategory()

  const handleDelete = () => {
    if (confirmDelete) {
      deleteSuperCategory(superCategory.id)
    } else {
      setConfirmDelete(true)
    }
  }

  return (
    <>
      <div className="border border-gray-600 rounded-lg overflow-hidden">
        <div className="bg-gray-750 px-4 py-3 flex items-center justify-between gap-3" style={{ backgroundColor: '#1f2937' }}>
          <button
            type="button"
            onClick={() => setExpanded(v => !v)}
            className="flex items-center gap-2 flex-1 text-left"
          >
            {expanded ? (
              <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />
            ) : (
              <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
            )}
            <span
              className="w-3 h-3 rounded-full flex-shrink-0"
              style={{ backgroundColor: superCategory.color }}
            />
            <span className="text-white font-semibold">{superCategory.name}</span>
            <span className="text-gray-500 text-xs ml-1">({superCategory.categories.length})</span>
          </button>

          <div className="flex items-center gap-1">
            {confirmDelete ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setConfirmDelete(false)}
                  disabled={isPending}
                  className="border-gray-600 text-gray-300 hover:bg-gray-700 text-xs"
                >
                  Cancelar
                </Button>
                <Button
                  size="sm"
                  onClick={handleDelete}
                  disabled={isPending}
                  className="bg-red-600 hover:bg-red-700 text-white text-xs"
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

        {expanded && superCategory.categories.length > 0 && (
          <div className="p-2 space-y-2 bg-gray-900">
            {superCategory.categories.map(cat => (
              <div key={cat.id} className="pl-4">
                <div className="flex items-center gap-3 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2">
                  <span
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="text-gray-300 text-sm">{cat.name}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {expanded && superCategory.categories.length === 0 && (
          <div className="px-4 py-3 bg-gray-900">
            <p className="text-gray-600 text-sm italic">Sin categorías asignadas</p>
          </div>
        )}
      </div>

      <EditSuperCategoryDialog
        superCategory={superCategory}
        open={editOpen}
        onOpenChange={setEditOpen}
      />
    </>
  )
}

export function ExpenseCategoriesPage() {
  const { data: categories = [], isLoading: loadingCategories } = useCategories()
  const { data: superCategories = [], isLoading: loadingSuperCategories } = useExpenseSuperCategories()
  const [createCategoryOpen, setCreateCategoryOpen] = useState(false)
  const [createSuperCategoryOpen, setCreateSuperCategoryOpen] = useState(false)

  const isLoading = loadingCategories || loadingSuperCategories
  const ungroupedCategories = categories.filter(c => !c.superCategoryId)

  return (
    <div className="p-4 sm:p-6 pt-16 md:pt-6 max-w-2xl mx-auto space-y-8">
      {/* Super Categories Section */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Layers className="w-5 h-5 text-indigo-400" />
            <h2 className="text-xl font-bold text-white">Super Categorías</h2>
          </div>
          <Button
            onClick={() => setCreateSuperCategoryOpen(true)}
            size="sm"
            className="bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            Nueva Super Categoría
          </Button>
        </div>

        {isLoading ? (
          <p className="text-gray-400 text-center py-4">Cargando...</p>
        ) : superCategories.length === 0 ? (
          <div className="text-center py-8 border border-dashed border-gray-700 rounded-lg">
            <Layers className="w-8 h-8 text-gray-600 mx-auto mb-2" />
            <p className="text-gray-500 text-sm">No hay super categorías aún</p>
            <p className="text-gray-600 text-xs mt-1">Las super categorías agrupan categorías por tema</p>
          </div>
        ) : (
          <div className="space-y-3">
            {superCategories.map(sc => (
              <SuperCategorySection key={sc.id} superCategory={sc} />
            ))}
          </div>
        )}
      </div>

      {/* Categories Section */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Tag className="w-5 h-5 text-yellow-400" />
            <h2 className="text-xl font-bold text-white">Categorías</h2>
          </div>
          <Button
            onClick={() => setCreateCategoryOpen(true)}
            size="sm"
            className="bg-yellow-600 hover:bg-yellow-700 text-white"
          >
            Nueva Categoría
          </Button>
        </div>

        {isLoading ? (
          <p className="text-gray-400 text-center py-4">Cargando...</p>
        ) : categories.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-gray-700 rounded-lg">
            <Tag className="w-10 h-10 text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400">No hay categorías aún</p>
            <p className="text-gray-500 text-sm mt-1">Crea una categoría para organizar tus gastos</p>
          </div>
        ) : (
          <div className="space-y-2">
            {ungroupedCategories.length > 0 && (
              <div className="space-y-2">
                {superCategories.length > 0 && (
                  <p className="text-gray-500 text-xs uppercase tracking-wide mb-2">Sin super categoría</p>
                )}
                {ungroupedCategories.map(category => (
                  <CategoryListItem key={category.id} category={category} superCategories={superCategories} />
                ))}
              </div>
            )}

            {superCategories.map(sc => {
              const grouped = categories.filter(c => c.superCategoryId === sc.id)
              if (grouped.length === 0) return null
              return (
                <div key={sc.id} className="space-y-2">
                  <div className="flex items-center gap-2 mt-3">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: sc.color }}
                    />
                    <p className="text-gray-400 text-xs uppercase tracking-wide">{sc.name}</p>
                  </div>
                  {grouped.map(category => (
                    <CategoryListItem key={category.id} category={category} superCategories={superCategories} />
                  ))}
                </div>
              )
            })}
          </div>
        )}
      </div>

      <CreateCategoryDialog open={createCategoryOpen} onOpenChange={setCreateCategoryOpen} />
      <CreateSuperCategoryDialog open={createSuperCategoryOpen} onOpenChange={setCreateSuperCategoryOpen} />
    </div>
  )
}
