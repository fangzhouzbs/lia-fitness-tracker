import { useTranslation } from 'react-i18next'

function DailyLogPage() {
  const { t } = useTranslation()

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">
        {t('navigation.dailyLog')}
      </h1>
      
      <div className="card">
        <h2 className="text-xl font-semibold mb-4">每日数据录入</h2>
        <p className="text-gray-600">
          这里是每日健身数据录入界面。功能开发中...
        </p>
      </div>
    </div>
  )
}

export default DailyLogPage