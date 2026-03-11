import { NavLink } from 'react-router-dom'
import { Bot, Users, X, ChevronLeft, ChevronRight, DollarSign, CreditCard, Receipt, Tag, Tags, Settings } from 'lucide-react'
import { UserInfo } from '../../../features/auth/components/UserInfo'
import { LogoutButton } from '../../../features/auth/components/LogoutButton'
import { useState } from 'react'

const navItems = [
  { to: '/bot', icon: Bot, label: 'Bot' },
  { to: '/deudores', icon: Users, label: 'Deudores' },
  { to: '/cuentas-por-cobrar', icon: DollarSign, label: 'Cuentas por Cobrar' },
  { to: '/subscription/manage', icon: CreditCard, label: 'Mi Suscripción' },
  { to: '/expenses', icon: Receipt, label: 'Mis Gastos' },
  { to: '/expenses/categories', icon: Tag, label: 'Categorías' },
  { to: '/expenses/tags', icon: Tags, label: 'Tags' },
  { to: '/settings', icon: Settings, label: 'Configuración' },
]

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false)

  const handleLinkClick = () => {
    // Close sidebar on mobile when clicking a link
    if (window.innerWidth < 768) {
      onClose()
    }
  }

  const toggleCollapse = () => {
    setIsCollapsed(!isCollapsed)
  }

  return (
    <>
      {/* Backdrop for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed md:static inset-y-0 left-0 z-50
          bg-gradient-to-b from-gray-900 to-gray-800 border-r border-gray-700 flex flex-col h-screen
          transition-all duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
          ${isCollapsed ? 'md:w-16' : 'w-64'}
        `}
      >
        {/* Header */}
        <div className="p-4 border-b border-gray-800 flex items-center justify-between">
          {!isCollapsed && (
            <div className="flex-1 min-w-0">
              <UserInfo />
            </div>
          )}

          {/* Close button (mobile only) */}
          <button
            onClick={onClose}
            className="md:hidden p-1 text-gray-400 hover:text-white ml-2"
            aria-label="Cerrar menú"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Collapse button (desktop only) */}
          <button
            onClick={toggleCollapse}
            className="hidden md:block p-1 text-gray-400 hover:text-white ml-2"
            aria-label={isCollapsed ? 'Expandir menú' : 'Colapsar menú'}
          >
            {isCollapsed ? (
              <ChevronRight className="w-5 h-5" />
            ) : (
              <ChevronLeft className="w-5 h-5" />
            )}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4">
          <ul className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    onClick={handleLinkClick}
                    className={({ isActive }) =>
                      `flex items-center ${isCollapsed ? 'justify-center' : 'gap-3'} px-4 py-3 rounded-lg transition-colors ${
                        isActive
                          ? 'bg-gradient-to-r from-yellow-400 to-orange-500 text-black font-semibold'
                          : 'text-gray-300 hover:bg-gray-800/50 hover:text-white'
                      }`
                    }
                    title={isCollapsed ? item.label : undefined}
                  >
                    <Icon className="w-5 h-5 flex-shrink-0" />
                    {!isCollapsed && <span className="font-medium">{item.label}</span>}
                  </NavLink>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-gray-800">
          <LogoutButton />
        </div>
      </aside>
    </>
  )
}
