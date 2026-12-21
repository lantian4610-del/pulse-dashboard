import { useMemo } from 'react'
import type { DashboardModule, ModuleProps } from '../types'
import Fortune from './Fortune'
import { getFortune } from './daily'

/**
 * 今日运势模块 —— 2 格宽 × 4 格高（细长签条）。
 * 纯本地确定性计算：同一天结果固定，跨零点自动切换，不联网、不依赖外部接口。
 */
function FortuneModule({ clock, size }: ModuleProps) {
  const fortune = useMemo(() => getFortune(clock), [clock])
  return <Fortune data={fortune} size={size} />
}

const module: DashboardModule = {
  meta: {
    id: 'fortune',
    label: '今日运势',
    description: '按日期生成的今日关键词、宜忌与幸运色（纯本地计算，每天固定）',
    col: 2,
    row: 4,
    x: 3,
    y: 4,
    order: 50,
    defaultEnabled: true,
  },
  Component: FortuneModule,
}

export default module
