import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '../components/UI/Card'
import { 
  TrendingUpIcon, 
  TrendingDownIcon,
  MinusIcon 
} from '@heroicons/react/24/outline'

interface MetricCardProps {
  title: string
  value: string | number
  change?: number
  changeType?: 'increase' | 'decrease' | 'neutral'
  icon?: React.ComponentType<{ className?: string }>
}

function MetricCard({ title, value, change, changeType = 'neutral', icon: Icon }: MetricCardProps) {
  const getChangeColor = () => {
    switch (changeType) {
      case 'increase': return 'text-green-600'
      case 'decrease': return 'text-red-600'
      default: return 'text-gray-600'
    }
  }

  const getChangeIcon = () => {
    switch (changeType) {
      case 'increase': return <TrendingUpIcon className="w-4 h-4" />
      case 'decrease': return <TrendingDownIcon className="w-4 h-4" />
      default: return <MinusIcon className="w-4 h-4" />
    }
  }

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {Icon && <Icon className="w-4 h-4 text-gray-500" />}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {change !== undefined && (
          <div className={`flex items-center text-xs ${getChangeColor()}`}>
            {getChangeIcon()}
            <span className="ml-1">
              {change > 0 ? '+' : ''}{change}%
            </span>
            <span className="text-gray-500 ml-2">from last week</span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function DashboardPage() {
  const { t } = useTranslation()

  const metrics = [
    {
      title: t('dashboard.energyLevel'),
      value: '7/10',
      change: 5,
      changeType: 'increase' as const
    },
    {
      title: t('dashboard.sleepQuality'),
      value: '85%',
      change: -2,
      changeType: 'decrease' as const
    },
    {
      title: t('dashboard.trainingLoad'),
      value: '450',
      change: 12,
      changeType: 'increase' as const
    },
    {
      title: t('dashboard.recoveryScore'),
      value: '72',
      change: 8,
      changeType: 'increase' as const
    }
  ]

  return (
    <div className="space-y-6">
      {/* Welcome section */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          {t('dashboard.title')}
        </h1>
        <p className="text-gray-600">
          {t('dashboard.welcome', { name: 'Lea' })}. {t('dashboard.today')}: {new Date().toLocaleDateString()}
        </p>
      </div>

      {/* Metrics grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {metrics.map((metric, index) => (
          <MetricCard key={index} {...metric} />
        ))}
      </div>

      {/* Charts section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>近期活动</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 flex items-center justify-center text-gray-500">
              图表区域 - 训练负载趋势图
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>能量水平趋势</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 flex items-center justify-center text-gray-500">
              图表区域 - 能量水平波动图
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent activity */}
      <Card>
        <CardHeader>
          <CardTitle>{t('dashboard.recentActivity')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <p className="font-medium">今日训练</p>
                <p className="text-sm text-gray-500">力量训练 - 60分钟</p>
              </div>
              <span className="text-sm text-gray-500">今天 15:30</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <p className="font-medium">睡眠记录</p>
                <p className="text-sm text-gray-500">7.5小时 - 质量良好</p>
              </div>
              <span className="text-sm text-gray-500">昨天 23:00</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default DashboardPage