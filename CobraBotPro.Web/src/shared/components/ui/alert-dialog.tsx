import * as React from "react"
import { AlertCircle, CheckCircle, Info, XCircle } from "lucide-react"
import { type VariantProps } from "class-variance-authority"
import { cn } from "../../utils/cn"
import { Button } from "./button"
import {
  alertDialogOverlayVariants,
  alertDialogContentVariants,
  alertDialogIconVariants,
} from "./alert-dialog-variants"

export interface AlertDialogProps extends VariantProps<typeof alertDialogContentVariants> {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  confirmText?: string
  cancelText?: string
  onConfirm?: () => void | Promise<void>
  onCancel?: () => void
  showCancel?: boolean
  icon?: React.ReactNode
}

export function AlertDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmText = "Aceptar",
  cancelText = "Cancelar",
  onConfirm,
  onCancel,
  showCancel = false,
  variant = "default",
  icon,
}: AlertDialogProps) {
  const [isConfirming, setIsConfirming] = React.useState(false)

  const handleConfirm = async () => {
    if (onConfirm) {
      setIsConfirming(true)
      try {
        await onConfirm()
      } finally {
        setIsConfirming(false)
      }
    }
    onOpenChange(false)
  }

  const handleCancel = () => {
    if (onCancel) {
      onCancel()
    }
    onOpenChange(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      handleCancel()
    }
  }

  const getDefaultIcon = () => {
    switch (variant) {
      case "success":
        return <CheckCircle className="h-6 w-6" />
      case "warning":
        return <AlertCircle className="h-6 w-6" />
      case "destructive":
        return <XCircle className="h-6 w-6" />
      default:
        return <Info className="h-6 w-6" />
    }
  }

  if (!open) return null

  return (
    <>
      {/* Overlay */}
      <div
        className={cn(alertDialogOverlayVariants())}
        data-state={open ? "open" : "closed"}
        onClick={handleCancel}
      />

      {/* Content */}
      <div
        role="alertdialog"
        aria-labelledby="alert-dialog-title"
        aria-describedby="alert-dialog-description"
        className={cn(alertDialogContentVariants({ variant }))}
        data-state={open ? "open" : "closed"}
        onKeyDown={handleKeyDown}
        tabIndex={-1}
      >
        {/* Icon */}
        <div className="flex justify-center">
          <div className={cn(alertDialogIconVariants({ variant }))}>
            {icon || getDefaultIcon()}
          </div>
        </div>

        {/* Title */}
        <div className="text-center">
          <h2
            id="alert-dialog-title"
            className="text-lg font-semibold leading-none tracking-tight"
          >
            {title}
          </h2>
        </div>

        {/* Description */}
        {description && (
          <div className="text-center">
            <p
              id="alert-dialog-description"
              className="text-sm text-muted-foreground"
            >
              {description}
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col-reverse sm:flex-row sm:justify-center gap-2 mt-4">
          {showCancel && (
            <Button
              variant="outline"
              onClick={handleCancel}
              disabled={isConfirming}
              className="sm:w-auto w-full"
            >
              {cancelText}
            </Button>
          )}
          <Button
            variant={variant === "destructive" ? "destructive" : "default"}
            onClick={handleConfirm}
            disabled={isConfirming}
            className="sm:w-auto w-full"
          >
            {isConfirming ? "Procesando..." : confirmText}
          </Button>
        </div>
      </div>
    </>
  )
}
