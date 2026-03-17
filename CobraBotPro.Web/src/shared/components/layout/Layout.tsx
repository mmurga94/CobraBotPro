import type { ReactNode } from 'react'
import { Sidebar } from './Sidebar'
import { useAtom } from 'jotai'
import { isSidebarOpenAtom } from './sidebarAtom'
import { Menu } from 'lucide-react'

interface LayoutProps {
  children: ReactNode
}

export function Layout({ children }: LayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useAtom(isSidebarOpenAtom)

  const handleOpenSidebar = () => {
    setIsSidebarOpen(true)
  }

  const handleCloseSidebar = () => {
    setIsSidebarOpen(false)
  }

  return (
    <div className="flex h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black">
      <Sidebar isOpen={isSidebarOpen} onClose={handleCloseSidebar} />

      <main className="flex-1 overflow-y-auto relative">
        {/* Hamburger button - only visible on mobile when sidebar is closed */}
        {!isSidebarOpen && (
          <button
            onClick={handleOpenSidebar}
            className="md:hidden fixed top-4 left-4 z-30 p-2 bg-gray-800 rounded-lg border border-gray-700 text-white hover:bg-gray-700 transition-colors"
            aria-label="Abrir menú"
          >
            <Menu className="w-6 h-6" />
          </button>
        )}

        {children}
      </main>
    </div>
  )
}
