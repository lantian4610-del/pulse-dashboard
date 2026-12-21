import type { DashboardModule, ModuleProps } from '../types'
import Clock from './Clock'

/**
 * 时钟模块 —— 统一栅格中的小卡（3 格宽 × 2 格高）。
 * 只负责时间，不含天气，避免与天气模块信息重复。
 */
function ClockModule({ size }: ModuleProps) {
  return <Clock size={size} />
}

const module: DashboardModule = {
  meta: {
    id: 'clock',
    label: '时钟',
    description: '大时钟 + 日期 + 今日进度，纯本地时间',
    col: 3,
    row: 2,
    x: 0,
    y: 0,
    order: 10,
    defaultEnabled: true,
  },
  Component: ClockModule,
}

export default module
