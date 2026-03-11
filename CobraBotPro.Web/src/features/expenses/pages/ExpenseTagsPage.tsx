import { useState } from 'react'
import { Tags } from 'lucide-react'
import { Button } from '../../../shared/components/ui/button'
import { useTags } from '../hooks/useTags'
import { TagListItem } from '../components/TagListItem'
import { CreateTagDialog } from '../components/CreateTagDialog'

export function ExpenseTagsPage() {
  const { data: tags = [], isLoading } = useTags()
  const [createOpen, setCreateOpen] = useState(false)

  return (
    <div className="p-4 sm:p-6 pt-16 md:pt-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Tags className="w-6 h-6 text-yellow-400" />
          <h1 className="text-2xl font-bold text-white">Tags de Gastos</h1>
        </div>
        <Button
          onClick={() => setCreateOpen(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white"
        >
          Nuevo Tag
        </Button>
      </div>

      {isLoading ? (
        <p className="text-gray-400 text-center py-8">Cargando...</p>
      ) : tags.length === 0 ? (
        <div className="text-center py-16">
          <Tags className="w-12 h-12 text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400 text-lg">No hay tags aún</p>
          <p className="text-gray-500 text-sm mt-1">Crea tags para clasificar tus gastos</p>
        </div>
      ) : (
        <div className="space-y-3">
          {tags.map((tag) => (
            <TagListItem key={tag.id} tag={tag} />
          ))}
        </div>
      )}

      <CreateTagDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  )
}
