import type { NewsDoc, NewsCategory } from '../../types'

/**
 * 解析外部 Agent 生成的 Markdown 新闻文件：
 *   --- frontmatter ---
 *   ## 类别
 *   ### 标题
 *   摘要正文（1~2 行）
 *   来源：xxx · 日期
 *   链接：https://...   （可选，用于点击看原文）
 */
export function parseNewsMarkdown(text: string): NewsDoc {
  const lines = text.replace(/\r\n/g, '\n').split('\n')
  let updated = ''
  const categories: NewsCategory[] = []
  let current: NewsCategory | null = null
  let pendingTitle: string | null = null
  let summaryParts: string[] = []
  let source = ''
  let date = ''
  let link = ''

  const flushNews = () => {
    if (current && pendingTitle) {
      const summary = summaryParts.join(' ').trim()
      current.items.push({
        title: pendingTitle,
        summary,
        source,
        date: date || undefined,
        url: link || undefined,
      })
    }
    pendingTitle = null
    summaryParts = []
    source = ''
    date = ''
    link = ''
  }

  let inFrontmatter = false
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i]
    const line = raw.trim()

    // frontmatter 区块
    if (i === 0 && line === '---') { inFrontmatter = true; continue }
    if (inFrontmatter) {
      if (line === '---') { inFrontmatter = false; continue }
      const m = line.match(/^updated:\s*(.+)$/)
      if (m) updated = m[1].trim()
      continue
    }

    if (line.startsWith('## ') && !line.startsWith('### ')) {
      flushNews()
      current = { name: line.slice(3).trim(), items: [] }
      categories.push(current)
    } else if (line.startsWith('### ')) {
      flushNews()
      pendingTitle = line.slice(4).trim()
    } else if (pendingTitle) {
      if (line.startsWith('链接：') || line.startsWith('链接:') || /^https?:\/\//.test(line)) {
        link = line.replace(/^链接[：:]\s*/, '').trim()
      } else if (line.startsWith('来源：') || line.startsWith('来源:')) {
        // 来源行形如「来源：AIBase · 2026-12-07」，拆出日期
        const s = line.replace(/^来源[：:]\s*/, '').trim()
        const dm = s.match(/[·•]\s*(\d{4}-\d{2}-\d{2})/)
        if (dm) { date = dm[1]; source = s.slice(0, dm.index).trim() }
        else source = s
      } else if (line && !line.startsWith('---')) {
        summaryParts.push(line)
      }
    }
  }
  flushNews()

  return { updated, categories: categories.filter((c) => c.items.length > 0) }
}
