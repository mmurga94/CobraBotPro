import { useContext, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Camera, Loader2, ArrowLeft } from 'lucide-react'
import { Button } from '../../../shared/components/ui/button'
import { Input } from '../../../shared/components/ui/input'
import { useExtractExpensesFromImage } from '../hooks/useExtractExpensesFromImage'
import { useBulkCreateExpenses } from '../hooks/useBulkCreateExpenses'
import { useCategories } from '../hooks/useCategories'
import { AlertContext } from '../../../app/providers/AlertProvider'
import type { BulkCreateExpenseItem, EditableExpenseRow } from '../types'

export function ImportExpensesPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState<'upload' | 'preview'>('upload')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [rows, setRows] = useState<EditableExpenseRow[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { mutateAsync: extractFromImage, isPending: isExtracting } = useExtractExpensesFromImage()
  const { mutateAsync: bulkCreate, isPending: isSaving } = useBulkCreateExpenses()
  const { data: categories = [] } = useCategories()
  const alertContext = useContext(AlertContext)

  const handleFileChange = (file: File) => {
    setImageFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) handleFileChange(file)
  }

  const handleAnalyze = async () => {
    if (!imageFile) return
    const formData = new FormData()
    formData.append('image', imageFile)
    try {
      const extracted = await extractFromImage(formData)
      setRows(
        extracted.map((item) => ({
          id: crypto.randomUUID(),
          description: item.description,
          amount: item.amount.toString(),
          date: item.date.split('T')[0],
          categoryId: '',
          selected: true,
        }))
      )
      setStep('preview')
    } catch (error) {
      alertContext?.showAlert({
        variant: 'destructive',
        title: 'Error al analizar la imagen',
        description: error instanceof Error ? error.message : 'Ocurrió un error inesperado',
      })
    }
  }

  const handleRowChange = (id: string, field: keyof EditableExpenseRow, value: string | boolean) => {
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, [field]: value } : row)))
  }

  const handleSelectAll = (checked: boolean) => {
    setRows((prev) => prev.map((row) => ({ ...row, selected: checked })))
  }

  const handleSave = async () => {
    const selected = rows.filter((r) => r.selected)
    if (selected.length === 0) return

    const expenses: BulkCreateExpenseItem[] = selected.map((r) => ({
      description: r.description,
      amount: parseFloat(r.amount),
      date: new Date(r.date).toISOString(),
      categoryId: r.categoryId ? parseInt(r.categoryId) : undefined,
    }))

    try {
      await bulkCreate(expenses)
      alertContext?.showAlert({
        variant: 'success',
        title: 'Gastos guardados',
        description: `Se guardaron ${selected.length} gasto${selected.length !== 1 ? 's' : ''} correctamente`,
      })
      navigate('/expenses')
    } catch (error) {
      alertContext?.showAlert({
        variant: 'destructive',
        title: 'Error al guardar gastos',
        description: error instanceof Error ? error.message : 'Ocurrió un error inesperado',
      })
    }
  }

  const allSelected = rows.length > 0 && rows.every((r) => r.selected)
  const selectedCount = rows.filter((r) => r.selected).length

  return (
    <div className="h-full overflow-auto bg-gradient-to-br from-gray-900 via-gray-800 to-black pb-28">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-gray-900/95 backdrop-blur border-b border-gray-700 px-4 py-3 flex items-center gap-3">
        <button
          onClick={() => (step === 'preview' ? setStep('upload') : navigate('/expenses'))}
          className="text-gray-400 hover:text-white transition-colors p-1"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-white font-semibold text-lg leading-tight">
            {step === 'upload' ? 'Importar desde foto' : 'Gastos detectados'}
          </h1>
          {step === 'preview' && (
            <p className="text-gray-400 text-sm">{rows.length} encontrado{rows.length !== 1 ? 's' : ''}</p>
          )}
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-6 space-y-4">
        {step === 'upload' ? (
          <>
            {/* Drop zone */}
            <div
              className="border-2 border-dashed border-gray-600 rounded-xl p-8 text-center cursor-pointer hover:border-green-500 transition-colors"
              onClick={() => fileInputRef.current?.click()}
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
            >
              {previewUrl ? (
                <img src={previewUrl} alt="Vista previa" className="max-h-72 mx-auto rounded-lg object-contain" />
              ) : (
                <>
                  <Camera className="w-14 h-14 text-gray-500 mx-auto mb-3" />
                  <p className="text-gray-300 text-base font-medium mb-1">
                    Arrastra una imagen o toca para seleccionar
                  </p>
                  <p className="text-gray-500 text-sm">Capturas de Yape, BCP, BBVA, etc.</p>
                </>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) handleFileChange(file)
              }}
            />

            <Button
              onClick={handleAnalyze}
              disabled={!imageFile || isExtracting}
              className="w-full bg-green-600 hover:bg-green-700 text-white h-12 text-base"
            >
              {isExtracting ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Analizando imagen...
                </>
              ) : (
                <>
                  <Camera className="w-5 h-5 mr-2" />
                  Analizar foto
                </>
              )}
            </Button>
          </>
        ) : (
          <>
            {rows.length === 0 ? (
              <div className="text-center py-16 space-y-4">
                <p className="text-gray-400 text-lg">No se detectaron movimientos en la imagen.</p>
                <Button
                  variant="outline"
                  onClick={() => setStep('upload')}
                  className="border-gray-600 text-gray-300 hover:bg-gray-700"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Volver a subir
                </Button>
              </div>
            ) : (
              <>
                {/* Select all */}
                <div className="flex items-center gap-3 bg-gray-800 border border-gray-700 rounded-xl px-4 py-3">
                  <input
                    type="checkbox"
                    id="select-all"
                    checked={allSelected}
                    onChange={(e) => handleSelectAll(e.target.checked)}
                    className="accent-green-500 w-5 h-5"
                  />
                  <label htmlFor="select-all" className="text-sm text-gray-300 select-none">
                    Seleccionar todos ({selectedCount}/{rows.length})
                  </label>
                </div>

                {/* Cards */}
                <div className="space-y-3">
                  {rows.map((row) => (
                    <div key={row.id} className={`rounded-xl p-4 space-y-3 border transition-all ${
                      row.selected
                        ? 'bg-gray-800 border-green-600'
                        : 'bg-gray-800/50 border-gray-700 opacity-60'
                    }`}>
                      {/* Header: checkbox + monto destacado */}
                      <div className="flex items-center justify-between">
                        <input
                          type="checkbox"
                          checked={row.selected}
                          onChange={(e) => handleRowChange(row.id, 'selected', e.target.checked)}
                          className="accent-green-500 w-5 h-5"
                        />
                        <div className="text-right">
                          <p className="text-xs text-gray-400">Monto</p>
                          <p className="text-green-400 font-bold text-xl">
                            S/ {parseFloat(row.amount || '0').toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                          </p>
                        </div>
                      </div>

                      {/* Descripción */}
                      <div>
                        <label className="text-xs text-gray-400 mb-1 block">Descripción</label>
                        <Input
                          value={row.description}
                          onChange={(e) => handleRowChange(row.id, 'description', e.target.value)}
                          placeholder="Descripción"
                          className="bg-gray-700 border-gray-600 text-white"
                        />
                      </div>

                      {/* Monto editable + Fecha */}
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-xs text-gray-400 mb-1 block">Monto (S/)</label>
                          <Input
                            type="number"
                            step="0.01"
                            value={row.amount}
                            onChange={(e) => handleRowChange(row.id, 'amount', e.target.value)}
                            placeholder="0.00"
                            className="bg-gray-700 border-gray-600 text-white"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-gray-400 mb-1 block">Fecha</label>
                          <input
                            type="date"
                            value={row.date}
                            onChange={(e) => handleRowChange(row.id, 'date', e.target.value)}
                            className="w-full bg-gray-700 border border-gray-600 text-white text-sm rounded-md px-2 py-2 focus:outline-none focus:ring-2 focus:ring-green-500"
                          />
                        </div>
                      </div>

                      {/* Categoría */}
                      <div>
                        <label className="text-xs text-gray-400 mb-1 block">Categoría</label>
                        <select
                          value={row.categoryId}
                          onChange={(e) => handleRowChange(row.id, 'categoryId', e.target.value)}
                          className="w-full bg-gray-700 border border-gray-600 rounded-md text-white text-sm px-2 py-2 focus:outline-none focus:ring-2 focus:ring-green-500"
                        >
                          <option value="">Sin categoría</option>
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>

      {/* Sticky save button */}
      {step === 'preview' && rows.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-gray-900/95 backdrop-blur border-t border-gray-700 p-4">
          <div className="max-w-2xl mx-auto">
            <Button
              onClick={handleSave}
              disabled={selectedCount === 0 || isSaving}
              className="w-full bg-green-600 hover:bg-green-700 text-white h-12 text-base"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Guardando...
                </>
              ) : (
                `Guardar seleccionados (${selectedCount})`
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
