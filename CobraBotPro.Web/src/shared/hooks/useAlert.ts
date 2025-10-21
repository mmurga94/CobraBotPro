import { useContext } from "react"
import { AlertContext } from "../../app/providers/AlertProvider"

export interface AlertOptions {
  title: string
  description?: string
  variant?: "default" | "success" | "warning" | "destructive"
  confirmText?: string
  cancelText?: string
  onConfirm?: () => void | Promise<void>
  onCancel?: () => void
  showCancel?: boolean
}

export interface ConfirmOptions extends Omit<AlertOptions, "showCancel"> {
  confirmText?: string
  cancelText?: string
}

export function useAlert() {
  const context = useContext(AlertContext)

  if (!context) {
    throw new Error("useAlert must be used within AlertProvider")
  }

  return {
    /**
     * Show an informational alert
     */
    show: (title: string, description?: string) => {
      context.showAlert({
        title,
        description,
        variant: "default",
        showCancel: false,
      })
    },

    /**
     * Show a success alert
     */
    success: (title: string, description?: string) => {
      context.showAlert({
        title,
        description,
        variant: "success",
        showCancel: false,
      })
    },

    /**
     * Show a warning alert
     */
    warning: (title: string, description?: string) => {
      context.showAlert({
        title,
        description,
        variant: "warning",
        showCancel: false,
      })
    },

    /**
     * Show an error alert
     */
    error: (title: string, description?: string) => {
      context.showAlert({
        title,
        description,
        variant: "destructive",
        showCancel: false,
      })
    },

    /**
     * Show a confirmation dialog that returns a promise
     */
    confirm: (options: ConfirmOptions): Promise<boolean> => {
      return new Promise((resolve) => {
        context.showAlert({
          ...options,
          showCancel: true,
          onConfirm: async () => {
            if (options.onConfirm) {
              await options.onConfirm()
            }
            resolve(true)
          },
          onCancel: () => {
            if (options.onCancel) {
              options.onCancel()
            }
            resolve(false)
          },
        })
      })
    },

    /**
     * Show a custom alert with full control
     */
    custom: (options: AlertOptions) => {
      context.showAlert(options)
    },
  }
}
