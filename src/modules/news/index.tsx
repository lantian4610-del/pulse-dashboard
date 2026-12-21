import { useMemo } from 'react'
import { useLocalFile } from '../../hooks/useLocalFile'
import type { NewsDoc } from '../../types'
import type { DashboardModule, ModuleProps } from '../types'
import NewsFeed from './NewsFeed'
import { parseNewsMarkdown } from './newsParser'

/**
 * 新闻模块 —— 5 格宽 × 8 格高，仪表盘中最大的一块（信息量最大）。
 * 数据来自外部 Agent 写入的本地 news.md，每分钟检查变化；模块自管读取与解析。
 */
function NewsModule({ size }: ModuleProps) {
  const file = useLocalFile(
    async () => {
      if (window.desktop?.readNews) {
        const r = await window.desktop.readNews()
        if (r.error && !r.text) throw new Error(r.error)
        return r
      }
      const res = await fetch('/data/news.md')
      if (!res.ok) throw new Error('未找到 data/news.md')
      return { text: await res.text(), mtime: Date.now() }
    },
    (r) => `${r.mtime}:${r.text.length}`,
    60_000
  )
  const doc = useMemo<NewsDoc | null>(
    () => (file.data ? parseNewsMarkdown(file.data.text) : null),
    [file.data]
  )

  return <NewsFeed doc={doc} updatedAt={file.updatedAt} error={file.error} size={size} />
}

const module: DashboardModule = {
  meta: {
    id: 'news',
    label: '新闻简报',
    description: '读取本地 news.md，多标签分类，每条可点开原文（由外部 Agent 生成）',
    col: 5,
    row: 8,
    x: 7,
    y: 0,
    order: 30,
    defaultEnabled: true,
  },
  Component: NewsModule,
}

export default module
