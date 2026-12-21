import { useAutoFetch } from '../../hooks/useAutoFetch'
import { getWeather } from '../../services/api'
import type { WeatherData } from '../../types'
import type { DashboardModule, ModuleProps } from '../types'
import Weather from './Weather'

/**
 * 天气模块 —— 统一栅格中 4 格宽 × 4 格高。
 * 当前实况 + 12 小时降水 + 7 天预报都在这一张卡里，
 * 是仪表盘唯一的天气信息来源，不与时钟卡重复。
 */
function WeatherModule({ settings, size }: ModuleProps) {
  const weather = useAutoFetch<WeatherData>(
    () => getWeather(settings),
    [settings.latitude, settings.longitude],
    { intervalMs: 10 * 60 * 1000 }
  )

  return <Weather data={weather.data} city={settings.city} error={weather.error} size={size} />
}

const module: DashboardModule = {
  meta: {
    id: 'weather',
    label: '天气实况',
    description: '当前天气 + 12小时降水 + 7天预报（Open-Meteo）',
    col: 4,
    row: 4,
    x: 3,
    y: 0,
    order: 20,
    defaultEnabled: true,
  },
  Component: WeatherModule,
}

export default module
