import type { WeatherData, MarketItem, QuoteData, Settings } from '../types'

/** 统一请求：Electron 内走主进程代理(绕 CORS)，浏览器开发时直接 fetch */
async function request(url: string, cacheSeconds = 0): Promise<any> {
  if (window.desktop?.isElectron && window.desktop.fetch) {
    return window.desktop.fetch({ url, cacheSeconds })
  }
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  try { return await res.json() } catch { return await res.text() }
}

/** 带超时的 Promise 包装 */
function withTimeout<T>(p: Promise<T>, ms = 10000): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('请求超时')), ms)),
  ])
}

// ---------------- 天气 (Open-Meteo, 免费无 key) ----------------
const WMO: Record<number, string> = {
  0: '晴', 1: '多云', 2: '阴', 3: '阴', 45: '雾', 48: '雾凇',
  51: '毛毛雨', 53: '毛毛雨', 55: '毛毛雨', 61: '小雨', 63: '中雨', 65: '大雨',
  71: '小雪', 73: '中雪', 75: '大雪', 80: '阵雨', 81: '阵雨', 82: '强阵雨',
  95: '雷阵雨', 96: '雷暴', 99: '雷暴',
}
export function weatherCodeText(code: number): string {
  return WMO[code] ?? '未知'
}

export async function getWeather(s: Settings): Promise<WeatherData> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${s.latitude}&longitude=${s.longitude}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,is_day,wind_speed_10m` +
    `&hourly=temperature_2m,precipitation_probability` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min` +
    `&timezone=Asia%2FShanghai&forecast_days=7`
  const d = await withTimeout(request(url, 600))

  // 取当前小时往后 12 小时
  const nowIdx = d.hourly.time.findIndex((t: string) => t >= d.current.time.slice(0, 13))
  const start = Math.max(0, nowIdx)
  return {
    temperature: d.current.temperature_2m,
    apparent: d.current.apparent_temperature,
    humidity: d.current.relative_humidity_2m,
    wind: d.current.wind_speed_10m,
    code: d.current.weather_code,
    isDay: d.current.is_day === 1,
    daily: {
      time: d.daily.time,
      max: d.daily.temperature_2m_max,
      min: d.daily.temperature_2m_min,
      code: d.daily.weather_code,
    },
    hourly: {
      time: d.hourly.time.slice(start, start + 12),
      temp: d.hourly.temperature_2m.slice(start, start + 12),
      pop: d.hourly.precipitation_probability.slice(start, start + 12),
    },
  }
}

// ---------------- 市场指数 (东方财富，保留备用，界面当前不展示) ----------------
const INDEXES = [
  { secid: '1.000001', name: '上证指数' },
  { secid: '0.399001', name: '深证成指' },
  { secid: '0.399006', name: '创业板指' },
  { secid: '1.000300', name: '沪深300' },
]
export async function getMarkets(): Promise<MarketItem[]> {
  const secids = INDEXES.map((i) => i.secid).join(',')
  const url = `https://push2.eastmoney.com/api/qt/ulist.np/get?fltt=2&secids=${secids}` +
    `&fields=f12,f14,f2,f3&ut=fa5fd1943c7b386f172d6893dbfba10b`
  const d = await withTimeout(request(url, 60))
  const diff = d?.data?.diff
  const arr = Array.isArray(diff) ? diff : Object.values(diff || {})
  if (!arr.length) throw new Error('行情暂不可用')
  return arr.map((x: any) => ({
    name: x.f14 || x.f12,
    price: Number(x.f2).toFixed(2),
    change: Number(x.f3),
  }))
}

// ---------------- 一言（国际版域名，实测可用） ----------------
export async function getQuote(): Promise<QuoteData> {
  const d = await withTimeout(request('https://international.v1.hitokoto.cn/?c=d&encode=json', 300))
  return { text: d.hitokoto, author: d.from_who || '佚名', source: d.from }
}

// ---------------- 节日倒计时（本地计算） ----------------
export interface Countdown {
  name: string
  date: string
  days: number
  isPast: boolean
}
export function getCountdowns(now = new Date()): Countdown[] {
  const year = now.getFullYear()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const raw: { name: string; md: string }[] = [
    { name: '圣诞', md: '12-25' },
    { name: '元旦', md: '01-01' },
    { name: '情人节', md: '02-14' },
    { name: '母亲节', md: '05-11' },
    { name: '中秋', md: '10-06' },
    { name: '春节', md: '02-17' },
  ]
  return raw.map((r) => {
    let [m, d] = r.md.split('-').map(Number)
    let target = new Date(year, m - 1, d).getTime()
    if (target < today) target = new Date(year + 1, m - 1, d).getTime()
    const days = Math.round((target - today) / 86400000)
    return { name: r.name, date: r.md, days, isPast: false }
  }).filter((c) => c.days <= 120).sort((a, b) => a.days - b.days).slice(0, 4)
}

export const CITY_OPTIONS = [
  { name: '武汉', lat: 30.5928, lon: 114.3055 },
  { name: '北京', lat: 39.9042, lon: 116.4074 },
  { name: '上海', lat: 31.2304, lon: 121.4737 },
  { name: '广州', lat: 23.1291, lon: 113.2644 },
  { name: '深圳', lat: 22.5431, lon: 114.0579 },
  { name: '杭州', lat: 30.2741, lon: 120.1551 },
  { name: '成都', lat: 30.5728, lon: 104.0668 },
  { name: '西安', lat: 34.3416, lon: 108.9398 },
]
