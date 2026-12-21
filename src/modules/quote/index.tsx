import { useAutoFetch } from '../../hooks/useAutoFetch'
import { getQuote } from '../../services/api'
import type { QuoteData } from '../../types'
import type { DashboardModule, ModuleProps } from '../types'
import Quote from './Quote'

/**
 * 每日一言模块 —— 2 格宽 × 4 格高。
 * 联网数据，30 分钟自动刷新，模块自管。
 */
function QuoteModule({ size }: ModuleProps) {
  const quote = useAutoFetch<QuoteData>(getQuote, [], { intervalMs: 30 * 60 * 1000 })
  return <Quote data={quote.data} size={size} />
}

const module: DashboardModule = {
  meta: {
    id: 'quote',
    label: '每日一言',
    description: '一句励志/哲思语录，联网自动刷新',
    col: 2,
    row: 4,
    x: 5,
    y: 4,
    order: 60,
    defaultEnabled: true,
  },
  Component: QuoteModule,
}

export default module
