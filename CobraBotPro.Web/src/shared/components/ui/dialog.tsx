import * as React from "react"
import { X } from "lucide-react"
import { cn } from "../../utils/cn"
import { Button } from "./button"
import { dialogOverlayVariants, dialogContentVariants } from "./dialog-variants"

export interface DialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: React.ReactNode
}

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
}: DialogProps) {
  const handleClose = () => {
    onOpenChange(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      handleClose()
    }
  }

  if (!open) return null

  return (
    <>
      {/* Overlay */}
      <div
        className={cn(dialogOverlayVariants())}
        data-state={open ? "open" : "closed"}
        onClick={handleClose}
      />

      {/* Content */}
      <div
        role="dialog"
        aria-labelledby="dialog-title"
        aria-describedby={description ? "dialog-description" : undefined}
        className={cn(dialogContentVariants())}
        data-state={open ? "open" : "closed"}
        onKeyDown={handleKeyDown}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="space-y-1.5">
            <h2
              id="dialog-title"
              className="text-lg font-semibold leading-none tracking-tight text-white"
            >
              {title}
            </h2>
            {description && (
              <p
                id="dialog-description"
                className="text-sm text-gray-400"
              >
                {description}
              </p>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClose}
            className="h-8 w-8 p-0 text-gray-400 hover:text-white"
          >
            <X className="h-4 w-4" />
            <span className="sr-only">Cerrar</span>
          </Button>
        </div>

        {/* Body */}
        <div className="flex-1">
          {children}
        </div>
      </div>
    </>
  )
}
