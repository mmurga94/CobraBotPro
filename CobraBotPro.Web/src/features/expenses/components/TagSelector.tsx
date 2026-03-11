import type { ExpenseTag } from '../types'

interface TagSelectorProps {
  tags: ExpenseTag[]
  selectedIds: number[]
  onChange: (ids: number[]) => void
}

export function TagSelector({ tags, selectedIds, onChange }: TagSelectorProps) {
  if (tags.length === 0) return null

  const toggle = (id: number) => {
    onChange(
      selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id]
    )
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {tags.map((tag) => {
        const selected = selectedIds.includes(tag.id)
        return (
          <button
            key={tag.id}
            type="button"
            onClick={() => toggle(tag.id)}
            className="flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium transition-all"
            style={
              selected
                ? { backgroundColor: tag.color, color: '#fff' }
                : { backgroundColor: 'transparent', color: tag.color, border: `1.5px solid ${tag.color}` }
            }
          >
            {tag.name}
          </button>
        )
      })}
    </div>
  )
}
