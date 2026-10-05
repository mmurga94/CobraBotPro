import { createContext } from "react"
import type { AlertDialogProps } from "../../shared/components/ui/alert-dialog"

// Separado de AlertProvider: Fast Refresh solo funciona si un archivo exporta únicamente componentes.
interface AlertContextType {
  showAlert: (options: Omit<AlertDialogProps, "open" | "onOpenChange">) => void
}

export const AlertContext = createContext<AlertContextType | null>(null)
