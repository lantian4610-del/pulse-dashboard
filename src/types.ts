export interface Settings {
  city: string
  latitude: number
  longitude: number
  alwaysOnTop: boolean
  startAtLogin: boolean
  refreshMinutes: number
  /**
   * 模块开关表：key = 模块 id，value = 是否启用。
   * 动态结构 —— 新增模块无需改这里，外壳会按其 defaultEnabled 自动补默认值。
   */
  modules: Record<string, boolean>
  /**
   * 模块尺寸表：key = 模块 id，value = 占格数。单位为「格」，不是像素。
   * 兼容旧配置；新版以 moduleLayout 为准（其中的 col/row 即尺寸）。
   */
  moduleSizes?: Record<string, ModuleSize>
  /**
   * 模块布局表：key = 模块 id，value = 在 12×8 栅格中的坐标与占格。
   * 由编辑模式下拖拽/缩放产生，即时持久化。缺失时用各模块 meta 的默认坐标与尺寸。
   */
  moduleLayout?: Record<string, ModuleLayout>
}

/** 模块在栅格中的完整布局：左上坐标 + 占格数，单位均为「格」 */
export interface ModuleLayout {
  x: number
  y: number
  col: number
  row: number
}

/** 模块占格：宽 col 格 × 高 row 格 */
export interface ModuleSize {
  col: number
  row: number
}

export interface WeatherData {
  temperature: number
  apparent: number
  humidity: number
  wind: number
  code: number
  isDay: boolean
  daily: { time: string[]; max: number[]; min: number[]; code: number[] }
  hourly: { time: string[]; temp: number[]; pop: number[] }
}

export interface MarketItem {
  name: string
  price: string
  change: number // 涨跌幅百分比，正为涨
}

export interface QuoteData {
  text: string
  author: string
  source: string
}

export interface Todo {
  id: string
  text: string
  done: boolean
  createdAt: number
  due?: string // YYYY-MM-DD 可选
}

export interface NewsItem {
  title: string
  summary: string
  source: string
  url?: string
  date?: string
}

export interface NewsCategory {
  name: string
  items: NewsItem[]
}

export interface NewsDoc {
  updated: string
  categories: NewsCategory[]
}

declare global {
  interface Window {
    desktop?: {
      getSettings: () => Promise<Settings>
      setSettings: (patch: Partial<Settings>) => Promise<Settings>
      fetch: (opts: { url: string; cacheSeconds?: number; method?: string; headers?: Record<string, string> }) => Promise<any>
      readNews: () => Promise<{ text: string; mtime: number; path?: string; error?: string }>
      getTodos: () => Promise<Todo[]>
      saveTodos: (todos: Todo[]) => Promise<boolean>
      getDataPath: () => Promise<string>
      minimize: () => Promise<void>
      quit: () => Promise<void>
      toggleFullscreen: () => Promise<boolean>
      openExternal: (url: string) => Promise<void>
      isElectron: boolean
    }
  }
}

export {}
