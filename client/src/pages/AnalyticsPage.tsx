import { useTranslation } from 'react-i18next'

function AnalyticsPage() {
  const { t } = useTranslation()

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">
        {t('navigation.analytics')}
      </h1>
      
      <div className="card">
        <h2 className="text-xl font-semibold mb-4">数据分析报告</h2>
        <p className="text-gray-600">
          这里是数据分析界面。功能开发中...
        </p>
      </div>
    </div>
  )
}

export default AnalyticsPage