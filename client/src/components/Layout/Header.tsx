import { useTranslation } from 'react-i18next'
import { useLanguage } from '../../contexts/LanguageContext'
import { LanguageIcon, SunIcon, MoonIcon } from '@heroicons/react/24/outline'

function Header() {
  const { t } = useTranslation()
  const { language, toggleLanguage } = useLanguage()

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between">
        {/* Page title */}
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            {t('navigation.dashboard')}
          </h1>
          <p className="text-sm text-gray-500 mt 1">
            {t('dashboard.welcome', { name: 'Lea' })}
          </p>
        </div>

        {/* Controls */}
        <div className="flex items-center space-x-4">
          {/* Language toggle */}
          <button
            onClick={toggleLanguage}
            className="flex items-center px-3 py-2 text-sm text-gray-600 hover:text-gray-900 transition-colors"
            title={`Switch to ${language === 'en' ? '中文' : 'English'}`}
          >
            <LanguageIcon className="w-5 h-5 mr-2" />
            {language === 'en' ? 'EN' : '中文'}
          </button>

          {/* Theme toggle (placeholder) */}
          <button
            className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
            title="Toggle theme"
          >
            <SunIcon className="w-5 h-5" />
          </button>

          {/* User avatar */}
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center">
              <span className="text-white text-sm font-medium">L</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}

export default Header