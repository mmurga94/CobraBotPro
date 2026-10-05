import { useContext, useEffect, useRef, useState } from 'react'
import { useAtomValue } from 'jotai'
import { useNavigate } from 'react-router-dom'
import { Camera, Loader2, ArrowLeft, Tag, Trash2, RotateCcw, ImagePlus, X, AlertTriangle, Sparkles } from 'lucide-react'
import { Button } from '../../../shared/components/ui/button'
import { Input } from '../../../shared/components/ui/input'
import { useExtractExpensesFromImage } from '../hooks/useExtractExpensesFromImage'
import { useBulkCreateExpenses } from '../hooks/useBulkCreateExpenses'
import { useCategories } from '../hooks/useCategories'
import { useTags } from '../hooks/useTags'
import { AlertContext } from '../../../app/providers/AlertContext'
import { CreateCategoryDialog } from '../components/CreateCategoryDialog'
import { TagSelector } from '../components/TagSelector'
import { localCurrencyAtom } from '../../settings/atoms/settingsAtom'
import { SUPPORTED_CURRENCIES, currencySymbol } from '../../settings/types'
import type { BulkCreateExpenseItem, EditableExpenseRow } from '../types'

export function ImportExpensesPage() {
  const navigate = useNavigate()
  const localCurrency = useAtomValue(localCurrencyAtom)
  const localInfo = SUPPORTED_CURRENCIES.find((c) => c.code === localCurrency)
  const [step, setStep] = useState<'upload' | 'preview'>('upload')
  const [imageFiles, setImageFiles] = useState<File[]>([])
  const [previewUrls, setPreviewUrls] = useState<string[]>([])
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [rows, setRows] = useState<EditableExpenseRow[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { mutateAsync: extractFromImage } = useExtractExpensesFromImage()
  const { mutateAsync: bulkCreate, isPending: isSaving } = useBulkCreateExpenses()
  const { data: categories = [] } = useCategories()
  const { data: tags = [] } = useTags()
  const alertContext = useContext(AlertContext)

  const handleAddFiles = (files: File[]) => {
    const imageOnly = files.filter((f) => f.type.startsWith('image/'))
    if (imageOnly.length === 0) return
    setImageFiles((prev) => [...prev, ...imageOnly])
    setPreviewUrls((prev) => [...prev, ...imageOnly.map((f) => URL.createObjectURL(f))])
  }

  const handleRemoveImage = (index: number) => {
    URL.revokeObjectURL(previewUrls[index])
    setImageFiles((prev) => prev.filter((_, i) => i !== index))
    setPreviewUrls((prev) => prev.filter((_, i) => i !== index))
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    handleAddFiles(Array.from(e.dataTransfer.files))
  }

  const handleAnalyze = async () => {
    if (imageFiles.length === 0) return
    setIsAnalyzing(true)
    try {
      const allExtracted = await Promise.all(
        imageFiles.map((file) => {
          const formData = new FormData()
          formData.append('image', file)
          return extractFromImage(formData)
        })
      )
      setRows(
        allExtracted.flat().map((item) => ({
          id: crypto.randomUUID(),
          description: item.description,
          amount: item.amount.toString(),
          date: item.date.split('T')[0],
          categoryId: item.autoCategoryId ? String(item.autoCategoryId) : '',
          currency: item.currency ?? localCurrency,
          selected: true,
          detail: '',
          tagIds: [],
          isDuplicate: item.isDuplicate ?? false,
          isAutoCategory: !!item.autoCategoryId,
        }))
      )
      setStep('preview')
    } catch (error) {
      alertContext?.showAlert({
        variant: 'destructive',
        title: 'Error al analizar las imágenes',
        description: error instanceof Error ? error.message : 'Ocurrió un error inesperado',
      })
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleRowChange = (id: string, field: keyof EditableExpenseRow, value: string | boolean) => {
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, [field]: value } : row)))
  }

  const handleTagChange = (id: string, tagIds: number[]) => {
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, tagIds } : row)))
  }

  const handleSelectAll = (checked: boolean) => {
    setRows((prev) => prev.map((row) => deletedIds.includes(row.id) ? row : { ...row, selected: checked }))
  }

  const handleSave = async () => {
    const selected = rows.filter((r) => r.selected && !deletedIds.includes(r.id))
    if (selected.length === 0) return

    const expenses: BulkCreateExpenseItem[] = selected.map((r) => ({
      description: r.description,
      amount: parseFloat(r.amount),
      date: new Date(r.date).toISOString(),
      categoryId: r.categoryId ? parseInt(r.categoryId) : undefined,
      currency: r.currency,
      detail: r.detail || undefined,
      tagIds: r.tagIds,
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

  const [deletedIds, setDeletedIds] = useState<string[]>([])
  const [showDeleted, setShowDeleted] = useState(false)

  const handleRestoreRow = (id: string) => {
    setDeletedIds((prev) => prev.filter((x) => x !== id))
  }

  const [isCategoryMode, setIsCategoryMode] = useState(false)
  const [categorySelectedIds, setCategorySelectedIds] = useState<string[]>([])
  const [bulkCategoryId, setBulkCategoryId] = useState('')
  const [isCreateCategoryOpen, setIsCreateCategoryOpen] = useState(false)

  const handleCategoryToggle = (id: string) => {
    setCategorySelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const handleCategorySelectAll = (checked: boolean) => {
    setCategorySelectedIds(
      checked ? rows.filter((r) => !r.categoryId && !deletedIds.includes(r.id)).map((r) => r.id) : []
    )
  }

  const handleBulkCategoryApply = () => {
    if (!bulkCategoryId) return
    setRows((prev) =>
      prev.map((row) => (categorySelectedIds.includes(row.id) ? { ...row, categoryId: bulkCategoryId } : row))
    )
    setBulkCategoryId('')
    setCategorySelectedIds([])
  }

  const exitCategoryMode = () => {
    setIsCategoryMode(false)
    setCategorySelectedIds([])
    setBulkCategoryId('')
  }

  const activeRows = rows.filter((r) => !deletedIds.includes(r.id))
  const allSelected = activeRows.length > 0 && activeRows.every((r) => r.selected)

  useEffect(() => {
    const remaining = rows.filter((r) => !deletedIds.includes(r.id))
    if (isCategoryMode && remaining.length > 0 && remaining.every((r) => r.categoryId)) {
      exitCategoryMode()
    }
  }, [isCategoryMode, rows, deletedIds])
  const selectedCount = activeRows.filter((r) => r.selected).length
  const visibleCategoryRows = rows.filter((r) => !r.categoryId && !deletedIds.includes(r.id))
  const allCategorySelected = visibleCategoryRows.length > 0 && visibleCategoryRows.every((r) => categorySelectedIds.includes(r.id))

  return (
    <div className="h-full overflow-auto bg-gradient-to-br from-gray-900 via-gray-800 to-black pb-28">
      <div className="max-w-2xl md:max-w-5xl mx-auto px-4 pt-16 md:pt-6 space-y-4">
        {/* Header */}
        <div className="flex items-center gap-3 mb-2">
          <button
            onClick={() => isCategoryMode ? exitCategoryMode() : step === 'preview' ? setStep('upload') : navigate('/expenses')}
            className="text-gray-400 hover:text-white transition-colors p-1"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-white font-semibold text-lg leading-tight">
              {isCategoryMode ? 'Categorizando gastos' : step === 'upload' ? 'Importar desde fotos' : 'Gastos detectados'}
            </h1>
            {step === 'preview' && (
              <p className="text-gray-400 text-sm">{rows.length} encontrado{rows.length !== 1 ? 's' : ''}</p>
            )}
          </div>
        </div>

        {step === 'upload' ? (
          <>
            {previewUrls.length === 0 ? (
              /* Empty drop zone */
              <div
                className="border-2 border-dashed border-gray-600 rounded-xl p-8 text-center cursor-pointer hover:border-green-500 transition-colors"
                onClick={() => fileInputRef.current?.click()}
                onDrop={handleDrop}
                onDragOver={(e) => e.preventDefault()}
              >
                <Camera className="w-14 h-14 text-gray-500 mx-auto mb-3" />
                <p className="text-gray-300 text-base font-medium mb-1">
                  Arrastra imágenes o toca para seleccionar
                </p>
                <p className="text-gray-500 text-sm">Capturas de Yape, BCP, BBVA, etc.</p>
              </div>
            ) : (
              /* Thumbnails grid */
              <div
                className="rounded-xl border border-gray-700 p-3"
                onDrop={handleDrop}
                onDragOver={(e) => e.preventDefault()}
              >
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {previewUrls.map((url, index) => (
                    <div key={index} className="relative group aspect-square">
                      <img
                        src={url}
                        alt={`Imagen ${index + 1}`}
                        className="w-full h-full object-cover rounded-lg"
                      />
                      <button
                        onClick={() => handleRemoveImage(index)}
                        className="absolute top-1 right-1 bg-black/60 hover:bg-black/80 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  {/* Add more button */}
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="aspect-square rounded-lg border-2 border-dashed border-gray-600 hover:border-green-500 transition-colors flex flex-col items-center justify-center gap-1 text-gray-500 hover:text-green-400"
                  >
                    <ImagePlus className="w-6 h-6" />
                    <span className="text-xs">Añadir</span>
                  </button>
                </div>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                const files = Array.from(e.target.files ?? [])
                if (files.length > 0) handleAddFiles(files)
                e.target.value = ''
              }}
            />

            <Button
              onClick={handleAnalyze}
              disabled={imageFiles.length === 0 || isAnalyzing}
              className="w-full bg-green-600 hover:bg-green-700 text-white h-12 text-base"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Analizando {imageFiles.length} imagen{imageFiles.length !== 1 ? 'es' : ''}...
                </>
              ) : (
                <>
                  <Camera className="w-5 h-5 mr-2" />
                  {imageFiles.length > 1
                    ? `Analizar ${imageFiles.length} fotos`
                    : 'Analizar foto'}
                </>
              )}
            </Button>
          </>
        ) : (
          <>
            {rows.length === 0 ? (
              <div className="text-center py-16 space-y-4">
                <p className="text-gray-400 text-lg">No se detectaron movimientos en las imágenes.</p>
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
                {!isCategoryMode ? (
                  /* Normal mode toolbar */
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-gray-800 border border-gray-700 rounded-xl px-4 py-3">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        id="select-all"
                        checked={allSelected}
                        onChange={(e) => handleSelectAll(e.target.checked)}
                        className="accent-green-500 w-5 h-5"
                      />
                      <label htmlFor="select-all" className="text-sm text-gray-300 select-none">
                        Seleccionar todos ({selectedCount}/{rows.filter((r) => !deletedIds.includes(r.id)).length})
                      </label>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setIsCategoryMode(true)}
                        className="flex items-center gap-1.5 text-xs font-medium text-yellow-400 hover:text-yellow-300 transition-colors"
                      >
                        <Tag className="w-3.5 h-3.5" />
                        Categorizar
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Category mode toolbar */
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 bg-yellow-500/10 border border-yellow-500/50 rounded-xl px-4 py-3">
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={allCategorySelected}
                          onChange={(e) => handleCategorySelectAll(e.target.checked)}
                          className="accent-yellow-400 w-5 h-5"
                        />
                        <span className="text-sm text-yellow-300 font-medium">
                          {categorySelectedIds.length > 0
                            ? `${categorySelectedIds.length} seleccionado${categorySelectedIds.length !== 1 ? 's' : ''}`
                            : 'Seleccionar para categorizar'}
                        </span>
                      </div>
                      <button
                        onClick={exitCategoryMode}
                        className="text-xs text-gray-400 hover:text-white transition-colors"
                      >
                        Volver
                      </button>
                    </div>
                    <div className="flex items-center gap-2 bg-gray-700 border border-yellow-500/30 rounded-xl px-4 py-3">
                        <select
                          value={bulkCategoryId}
                          onChange={(e) => setBulkCategoryId(e.target.value)}
                          className="flex-1 bg-gray-600 border border-gray-500 rounded-md text-white text-sm px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-yellow-400"
                        >
                          <option value="">Elegir categoría...</option>
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                          ))}
                        </select>
                        <button
                          onClick={() => setIsCreateCategoryOpen(true)}
                          title="Nueva categoría"
                          className="flex-shrink-0 text-xs font-bold text-yellow-400 hover:text-yellow-300 bg-gray-600 hover:bg-gray-500 border border-gray-500 px-2 py-1.5 rounded-md transition-colors"
                        >
                          +
                        </button>
                        <button
                          onClick={handleBulkCategoryApply}
                          disabled={!bulkCategoryId}
                          className="flex-shrink-0 text-xs font-semibold bg-yellow-500 hover:bg-yellow-400 disabled:opacity-40 text-black px-3 py-1.5 rounded-md transition-colors"
                        >
                          Aplicar
                        </button>
                      </div>
                  </div>
                )}

                {/* Cards */}
                <div className="flex flex-col gap-2">
                  {/* Desktop column headers */}
                  {!isCategoryMode && (
                    <div className="hidden md:grid md:grid-cols-[auto_1fr_1fr_6rem_8rem_7rem_9rem_9rem_5rem_auto] md:gap-2 md:px-3 text-xs text-gray-500 font-medium">
                      <div />
                      <div>Descripción</div>
                      <div>Detalle</div>
                      <div>Monto</div>
                      <div>Fecha</div>
                      <div>Moneda</div>
                      <div>Categoría</div>
                      <div>Tags</div>
                      <div className="text-right">Total</div>
                      <div />
                    </div>
                  )}

                  {(isCategoryMode ? rows.filter((r) => !r.categoryId && !deletedIds.includes(r.id)) : rows.filter((r) => !deletedIds.includes(r.id))).map((row) =>
                    isCategoryMode ? (
                      /* Compact category-mode card */
                      <div
                        key={row.id}
                        className={`rounded-xl border transition-all flex items-center gap-3 px-4 py-3 cursor-pointer
                          ${categorySelectedIds.includes(row.id)
                            ? 'bg-gray-800 border-yellow-500'
                            : 'bg-gray-800 border-gray-700'
                          }`}
                        onClick={() => handleCategoryToggle(row.id)}
                      >
                        <input
                          type="checkbox"
                          checked={categorySelectedIds.includes(row.id)}
                          onChange={() => handleCategoryToggle(row.id)}
                          onClick={(e) => e.stopPropagation()}
                          className="accent-yellow-400 w-4 h-4 flex-shrink-0"
                        />
                        <p className="flex-1 text-sm text-white truncate">{row.description}</p>
                        <p className="text-xs text-gray-400 flex-shrink-0">{row.date}</p>
                        <p className="text-sm font-bold text-green-400 flex-shrink-0 whitespace-nowrap">
                          {currencySymbol(row.currency)}{parseFloat(row.amount || '0').toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                    ) : (
                      /* Full editable card */
                      <div key={row.id} className={`rounded-xl border transition-all
                        flex flex-col p-4 gap-3
                        md:grid md:grid-cols-[auto_1fr_1fr_6rem_8rem_7rem_9rem_9rem_5rem_auto] md:items-center md:gap-2 md:p-2.5 md:rounded-lg
                        ${row.isDuplicate
                          ? row.selected ? 'bg-red-900/20 border-red-500' : 'bg-red-900/10 border-red-800 opacity-60'
                          : row.isAutoCategory
                            ? row.selected ? 'bg-yellow-900/20 border-yellow-500' : 'bg-yellow-900/10 border-yellow-700 opacity-60'
                            : row.selected ? 'bg-gray-800 border-green-600' : 'bg-gray-800/50 border-gray-700 opacity-60'
                        }`}>

                        {/* Checkbox — desktop only (left col) */}
                        <div className="hidden md:flex md:items-center md:justify-center">
                          <input type="checkbox" checked={row.selected} onChange={(e) => handleRowChange(row.id, 'selected', e.target.checked)} className="accent-green-500 w-4 h-4" />
                        </div>

                        {/* Descripción */}
                        <div>
                          <label className="text-xs text-gray-400 mb-1 block md:hidden">Descripción</label>
                          {row.isDuplicate && (
                            <div className="flex items-center gap-1 text-red-400 text-xs mb-1">
                              <AlertTriangle className="w-3 h-3" />
                              <span>Ya existe un gasto igual</span>
                            </div>
                          )}
                          {row.isAutoCategory && !row.isDuplicate && (
                            <div className="flex items-center gap-1 text-yellow-400 text-xs mb-1">
                              <Sparkles className="w-3 h-3" />
                              <span>Categoría asignada automáticamente</span>
                            </div>
                          )}
                          <Input
                            value={row.description}
                            onChange={(e) => handleRowChange(row.id, 'description', e.target.value)}
                            placeholder="Descripción"
                            className="bg-gray-700 border-gray-600 text-white text-sm"
                          />
                        </div>

                        {/* Detalle */}
                        <div>
                          <label className="text-xs text-gray-400 mb-1 block md:hidden">Detalle (opcional)</label>
                          <Input
                            value={row.detail}
                            onChange={(e) => handleRowChange(row.id, 'detail', e.target.value)}
                            placeholder="Alias o detalle"
                            className="bg-gray-700 border-gray-600 text-white text-sm"
                          />
                        </div>

                        {/* Monto + Fecha — 2 cols on mobile, transparent on desktop */}
                        <div className="grid grid-cols-2 gap-2 md:contents">
                          <div>
                            <label className="text-xs text-gray-400 mb-1 block md:hidden">Monto</label>
                            <Input
                              type="number"
                              step="0.01"
                              value={row.amount}
                              onChange={(e) => handleRowChange(row.id, 'amount', e.target.value)}
                              placeholder="0.00"
                              className="bg-gray-700 border-gray-600 text-white text-sm w-full"
                            />
                          </div>
                          <div>
                            <label className="text-xs text-gray-400 mb-1 block md:hidden">Fecha</label>
                            <input
                              type="date"
                              value={row.date}
                              onChange={(e) => handleRowChange(row.id, 'date', e.target.value)}
                              className="w-full bg-gray-700 border border-gray-600 text-white text-sm rounded-md px-2 py-2 focus:outline-none focus:ring-2 focus:ring-green-500"
                            />
                          </div>
                        </div>

                        {/* Moneda */}
                        <div>
                          <label className="text-xs text-gray-400 mb-1 block md:hidden">Moneda</label>
                          <div className="flex rounded-md border border-gray-600 overflow-hidden">
                            <button
                              type="button"
                              onClick={() => handleRowChange(row.id, 'currency', localCurrency)}
                              className={`flex-1 px-2 py-1.5 text-xs font-medium transition-colors ${row.currency === localCurrency ? 'bg-green-600 text-white' : 'bg-gray-700 text-gray-400 hover:bg-gray-600'}`}
                            >
                              {localInfo?.symbol ?? localCurrency}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRowChange(row.id, 'currency', 'USD')}
                              className={`flex-1 px-2 py-1.5 text-xs font-medium transition-colors ${row.currency === 'USD' ? 'bg-green-600 text-white' : 'bg-gray-700 text-gray-400 hover:bg-gray-600'}`}
                            >
                              $
                            </button>
                          </div>
                        </div>

                        {/* Categoría */}
                        <div>
                          <label className="text-xs text-gray-400 mb-1 block md:hidden">Categoría</label>
                          <select
                            value={row.categoryId}
                            onChange={(e) => handleRowChange(row.id, 'categoryId', e.target.value)}
                            className="w-full bg-gray-700 border border-gray-600 rounded-md text-white text-sm px-2 py-2 focus:outline-none focus:ring-2 focus:ring-green-500"
                          >
                            <option value="">Sin categoría</option>
                            {categories.map((c) => (
                              <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                          </select>
                        </div>

                        {/* Tags */}
                        {tags.length > 0 && (
                          <div>
                            <label className="text-xs text-gray-400 mb-1 block md:hidden">Tags</label>
                            <TagSelector
                              tags={tags}
                              selectedIds={row.tagIds}
                              onChange={(ids) => handleTagChange(row.id, ids)}
                            />
                          </div>
                        )}
                        {tags.length === 0 && <div className="hidden md:block" />}

                        {/* Total — desktop only */}
                        <div className="hidden md:block text-right">
                          <p className="text-green-400 font-bold text-sm whitespace-nowrap">
                            {currencySymbol(row.currency)}{parseFloat(row.amount || '0').toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                          </p>
                        </div>

                        {/* Delete — desktop only */}
                        <div className="hidden md:flex md:justify-center">
                          <button
                            onClick={() => {
                              setDeletedIds((prev) => prev.includes(row.id) ? prev : [...prev, row.id])
                              setCategorySelectedIds((prev) => prev.filter((id) => id !== row.id))
                            }}
                            className="text-red-500 hover:text-red-400 transition-colors p-1"
                            title="Eliminar"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Footer — mobile only */}
                        <div className="flex items-center justify-between pt-1 border-t border-gray-700 md:hidden">
                          <input type="checkbox" checked={row.selected} onChange={(e) => handleRowChange(row.id, 'selected', e.target.checked)} className="accent-green-500 w-5 h-5" />
                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <p className="text-green-400 font-bold text-xl">
                                {currencySymbol(row.currency)}{parseFloat(row.amount || '0').toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                              </p>
                            </div>
                            <button
                              onClick={() => {
                                setDeletedIds((prev) => prev.includes(row.id) ? prev : [...prev, row.id])
                                setCategorySelectedIds((prev) => prev.filter((id) => id !== row.id))
                              }}
                              className="text-red-500 hover:text-red-400 transition-colors"
                              title="Eliminar"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  )}
                </div>

                {/* Deleted rows */}
                {deletedIds.length > 0 && (
                  <div>
                    <button
                      onClick={() => setShowDeleted((v) => !v)}
                      className="flex items-center gap-2 text-xs text-gray-500 hover:text-gray-300 transition-colors py-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {showDeleted ? 'Ocultar eliminados' : `Ver eliminados (${deletedIds.length})`}
                    </button>

                    {showDeleted && (
                      <div className="mt-2 flex flex-col gap-2">
                        {rows.filter((r) => deletedIds.includes(r.id)).map((row) => (
                          <div key={row.id} className="flex items-center justify-between gap-3 rounded-lg border border-gray-700 bg-gray-800/40 px-4 py-2.5 opacity-50">
                            <div className="flex-1 min-w-0">
                              <p className="text-sm text-gray-400 truncate line-through">{row.description}</p>
                              <p className="text-xs text-gray-500">
                                {currencySymbol(row.currency)}{parseFloat(row.amount || '0').toLocaleString('es-MX', { minimumFractionDigits: 2 })} · {row.date}
                              </p>
                            </div>
                            <button
                              onClick={() => handleRestoreRow(row.id)}
                              className="flex-shrink-0 text-xs text-green-400 hover:text-green-300 flex items-center gap-1 transition-colors"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              Restaurar
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>

      <CreateCategoryDialog open={isCreateCategoryOpen} onOpenChange={setIsCreateCategoryOpen} />

      {/* Sticky save button */}
      {step === 'preview' && rows.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-gray-900/95 backdrop-blur border-t border-gray-700 p-4">
          <div className="max-w-2xl mx-auto">
            {isCategoryMode ? (
              <Button
                onClick={handleBulkCategoryApply}
                disabled={!bulkCategoryId || categorySelectedIds.length === 0}
                className="w-full bg-yellow-500 hover:bg-yellow-400 text-black h-12 text-base font-semibold"
              >
                {categorySelectedIds.length > 0
                  ? `Aplicar categoría a ${categorySelectedIds.length} gasto${categorySelectedIds.length !== 1 ? 's' : ''}`
                  : 'Selecciona gastos para categorizar'}
              </Button>
            ) : (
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
            )}
          </div>
        </div>
      )}
    </div>
  )
}
