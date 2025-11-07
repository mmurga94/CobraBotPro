import { LayoutGrid, Table2 } from 'lucide-react'
import { Button } from '../../../shared/components/ui/button'

type ViewMode = 'cards' | 'table'

interface ViewToggleProps {
  view: ViewMode
  onViewChange: (view: ViewMode) => void
}

export function ViewToggle({ view, onViewChange }: ViewToggleProps) {
  return (
    <div className="flex items-center gap-2 bg-gray-800 rounded-lg border border-gray-700 p-1">
      <Button
        variant={view === 'cards' ? 'default' : 'ghost'}
        size="sm"
        onClick={() => onViewChange('cards')}
        className={
          view === 'cards'
            ? 'bg-blue-600 hover:bg-blue-700 text-white'
            : 'text-gray-400 hover:text-white hover:bg-gray-700'
        }
      >
        <LayoutGrid className="w-4 h-4 mr-2" />
        Tarjetas
      </Button>
      <Button
        variant={view === 'table' ? 'default' : 'ghost'}
        size="sm"
        onClick={() => onViewChange('table')}
        className={
          view === 'table'
            ? 'bg-blue-600 hover:bg-blue-700 text-white'
            : 'text-gray-400 hover:text-white hover:bg-gray-700'
        }
      >
        <Table2 className="w-4 h-4 mr-2" />
        Tabla
      </Button>
    </div>
  )
}
