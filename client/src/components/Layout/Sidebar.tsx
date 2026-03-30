import { NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../contexts/AuthContext'
import { 
  HomeIcon, 
  ClipboardDocumentIcon,
  ChartBarIcon,
  LightBulbIcon,
  Cog6ToothIcon,
  ArrowLeftOnRectangleIcon
} from '@heroicons/react/24/outline'

function Sidebar() {
  const { t } = useTranslation()
  const { user, logout } = useAuth()

  const navItems = [
    { 
      path: '/dashboard', 
      icon: HomeIcon, 
      label: t('navigation.dashboard')
    },
    { 
      path: '/daily-log', 
      icon: ClipboardDocumentIcon, 
      label: t('navigation.dailyLog')
    },
    { 
      path: '/analytics', 
      icon: ChartBarIcon, 
      label: t('navigation.analytics')
    },
    { 
      path: '/insights', 
      icon: LightBulbIcon, 
      label: t('navigation.insights')
    },
    { 
      path: '/settings', 
      icon: Cog6ToothIcon, 
      label: t('navigation.settings')
    },
  ]

  return (
    <div className="w-64 bg-white shadow-lg flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-gray-200">
        <h1 className="text-xl font-bold text-primary-600">Lea Fitness</h1>
        <p className="text-sm text-gray-500 mt-1">Athlete Analytics</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  className={({ isActive }) =>
                    `flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                      isActive
                        ? 'bg-primary-50 text-primary-700 border border-primary-200'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }`
                  }
                >
                  <Icon className="w-5 h-5 mr-3" />
                  {item.label}
                </NavLink>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* User info and logout */}
      <div className="p-4 border-t border-gray-200">
        {user && (
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-900">{user.username}</p>
              <p className="text-xs text-gray-500 capitalize">{user.role}</p>
            </div>
            <button
              onClick={logout}
              className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
              title="Logout"
            >
              <ArrowLeftOnRectangleIcon className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default Sidebar