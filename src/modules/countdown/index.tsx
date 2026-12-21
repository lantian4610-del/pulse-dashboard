import { useMemo } from 'react'
import { getCountdowns } from '../../services/api'
import type { DashboardModule, ModuleProps } from '../types'
import Countdown from './Countdown'

/**
 * 节日倒计时模块 —— 3 格宽 × 2 格高。
 * 纯本地计算，按外壳传入的 clock 每分钟更新。
 */
function CountdownModule({ clock, size }: ModuleProps) {
  const items = useMemo(() => getCountdowns(clock), [clock])
  return <Countdown items={items} size={size} />
}

const module: DashboardModule = {
  meta: {
    id: 'countdown',
    label: '节日倒计时',
    description: '近期节日/旺季倒计时，本地计算无需联网',
    col: 3,
    row: 2,
    x: 0,
    y: 2,
    order: 70,
    defaultEnabled: true,
  },
  Component: CountdownModule,
}

export default module
