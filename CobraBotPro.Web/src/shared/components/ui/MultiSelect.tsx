import { useState, useRef, useEffect } from 'react'
import { ChevronDown, Check } from 'lucide-react'
import { Button } from './button'

interface MultiSelectOption {
  value: number | string
  label: string
}

interface MultiSelectProps {
  options: MultiSelectOption[]
  value: (number | string)[]
  onChange: (value: (number | string)[]) => void
  placeholder?: string
  disabled?: boolean
}

export function MultiSelect({
  options,
  value,
  onChange,
  placeholder = 'Seleccionar...',
  disabled = false
}: MultiSelectProps) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  const handleToggle = (optionValue: number | string) => {
    if (value.includes(optionValue)) {
      onChange(value.filter(v => v !== optionValue))
    } else {
      onChange([...value, optionValue])
    }
  }

  const handleSelectAll = () => {
    onChange(options.map(opt => opt.value))
  }

  const handleClearAll = () => {
    onChange([])
  }

  const displayText = value.length === 0
    ? placeholder
    : `${value.length} seleccionado${value.length !== 1 ? 's' : ''}`

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className="h-9 min-w-[180px] rounded-md border border-gray-700 bg-gray-700 px-3 py-1 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-between gap-2"
      >
        <span className="truncate">{displayText}</span>
        <ChevronDown
          className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1 w-full min-w-[250px] rounded-md border border-gray-700 bg-gray-800 shadow-lg">
          {/* Quick Action Buttons */}
          <div className="flex items-center gap-2 p-2 border-b border-gray-700">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSelectAll}
              className="flex-1 h-7 text-xs border-gray-600 text-gray-300 hover:bg-gray-700"
            >
              Todos
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleClearAll}
              className="flex-1 h-7 text-xs border-gray-600 text-gray-300 hover:bg-gray-700"
            >
              Limpiar
            </Button>
          </div>

          {/* Options List */}
          <div className="max-h-[200px] overflow-y-auto p-2">
            {options.length === 0 ? (
              <div className="text-sm text-gray-400 text-center py-2">
                No hay opciones disponibles
              </div>
            ) : (
              options.map((option) => {
                const isSelected = value.includes(option.value)
                return (
                  <label
                    key={option.value}
                    className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-gray-700 cursor-pointer text-sm text-white"
                  >
                    <div className={`w-4 h-4 rounded border flex items-center justify-center ${
                      isSelected
                        ? 'bg-blue-600 border-blue-600'
                        : 'border-gray-600 bg-gray-700'
                    }`}>
                      {isSelected && <Check className="w-3 h-3 text-white" />}
                    </div>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => handleToggle(option.value)}
                      className="sr-only"
                    />
                    <span className="truncate">{option.label}</span>
                  </label>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}
