import { createContext, useState } from "react"
import type { ReactNode } from "react"
import { AlertDialog, type AlertDialogProps } from "../../shared/components/ui/alert-dialog"

interface AlertContextType {
  showAlert: (options: Omit<AlertDialogProps, "open" | "onOpenChange">) => void
}

export const AlertContext = createContext<AlertContextType | null>(null)

interface AlertProviderProps {
  children: ReactNode
}

export function AlertProvider({ children }: AlertProviderProps) {
  const [alertProps, setAlertProps] = useState<Omit<AlertDialogProps, "open" | "onOpenChange"> | null>(null)
  const [isOpen, setIsOpen] = useState(false)

  const showAlert = (options: Omit<AlertDialogProps, "open" | "onOpenChange">) => {
    setAlertProps(options)
    setIsOpen(true)
  }

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open)
    if (!open) {
      // Reset alert props after close animation
      setTimeout(() => {
        setAlertProps(null)
      }, 200)
    }
  }

  return (
    <AlertContext.Provider value={{ showAlert }}>
      {children}
      {alertProps && (
        <AlertDialog
          {...alertProps}
          open={isOpen}
          onOpenChange={handleOpenChange}
        />
      )}
    </AlertContext.Provider>
  )
}
