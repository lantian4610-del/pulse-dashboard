import { useState } from 'react'
import type { ModuleSize, NewsDoc, NewsItem } from '../../types'
import { moduleBox } from '../layout'

/** Electron 走主进程系统浏览器；浏览器预览降级为新标签页 */
function openArticle(url: string) {
  if (window.desktop?.openExternal) {
    window.desktop.openExternal(url).catch(() => {
      window.open(url, '_blank', 'noopener,noreferrer')
    })
    return
  }
  window.open(url, '_blank', 'noopener,noreferrer')
}

function NewsBody({ item, index, showSummary, summaryLines }: { item: NewsItem; index: number; showSummary: boolean; summaryLines: string }) {
  return (
    <>
      <div className="flex items-start gap-2.5">
        <span className={`font-mono fs-meta mt-0.5 w-[1.6em] shrink-0 ${index < 3 ? 'text-accent/85' : 'text-white/25'}`}>
          {String(index + 1).padStart(2, '0')}
        </span>
        <p className="fs-body font-medium text-white/90 line-clamp-2">
          {item.title}
        </p>
      </div>
      {showSummary && item.summary && (
        <p className={`fs-meta text-white/45 mt-1.5 pl-[1.6em] ${summaryLines}`}>
          {item.summary}
        </p>
      )}
      <div className="flex items-center justify-between gap-2 pl-[1.6em] mt-auto pt-1.5">
        <p className="fs-meta text-white/30 truncate">
          {item.source}
          {item.date && (
            <>
              <span className="text-white/15 mx-1.5">·</span>
              <span className="font-mono tnum">{item.date}</span>
            </>
          )}
        </p>
        {item.url && (
          <svg className="w-3.5 h-3.5 text-accent/45 group-hover:text-accent transition-colors shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M7 17L17 7M8 7h9v9" />
          </svg>
        )}
      </div>
    </>
  )
}

/** 新闻简报：按占格自适应信息量 —— 大卡 5 条带摘要，小卡 2~3 条纯标题 */
export default function NewsFeed({ doc, updatedAt, error, size }: {
  doc: NewsDoc | null
  updatedAt: number | null
  error: string | null
  size: ModuleSize
}) {
  const [active, setActive] = useState<string | null>(null)
  const { shape, tier, col, area } = moduleBox(size)

  const horizontal = shape === 'wide'
  const compact = tier === 'xs' || tier === 'sm'
  // 条目上限：大卡 5 条，逐档递减；横条卡只有 2 行高，最多 2 条
  const itemLimit = horizontal ? 2 : tier === 'lg' ? 5 : tier === 'md' ? 4 : 3
  const showSummary = !compact && !horizontal && area >= 10
  const showTabs = col >= 3 && !horizontal && tier !== 'xs'
  // 中/大卡条目撑满列表高度（标题在上、来源贴底），避免底部一大片空白
  const fillRows = !compact && !horizontal && area >= 10
  const summaryLines = tier === 'lg' ? 'line-clamp-3' : 'line-clamp-2'

  const categories = doc?.categories || []
  const current = categories.find((c) => c.name === active) || categories[0]
  const items = (current?.items || []).slice(0, itemLimit)

  if (error && !doc) {
    return <section className="glass pad-mod flex flex-col h-full"><div className="flex-1 flex items-center justify-center text-white/40 fs-body">{error}</div></section>
  }
  if (!doc || !categories.length) {
    return <section className="glass pad-mod flex flex-col h-full"><div className="flex-1 flex items-center justify-center text-white/40 fs-body animate-pulse">正在读取本地新闻…（data/news.md）</div></section>
  }

  return (
    <section className="glass pad-mod flex flex-col h-full min-h-0 overflow-hidden">
      {/* 标题 */}
      <div className="flex items-center justify-between gap-3 shrink-0 mb-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-1 h-3.5 rounded-full bg-accent/70 shrink-0" />
          <h3 className="card-label truncate">新闻简报</h3>
          {!compact && <span className="glass-chip rounded-full px-2 py-0.5 font-mono fs-meta tracking-[0.14em] text-accent/70 shrink-0">LIVE</span>}
        </div>
        {!compact && (
          <span className="font-mono fs-meta text-white/25 tnum whitespace-nowrap hidden sm:inline">
            {items.some((n) => n.url) && <span className="text-accent/55 mr-2">↗ 可点开原文</span>}
            {doc.updated && `更新 ${doc.updated.slice(5)}`}
            {updatedAt && ` · ${new Date(updatedAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`}
          </span>
        )}
      </div>

      {/* 分类标签：过窄的卡会折行，所以只在中大卡显示 */}
      {showTabs && (
        <div className="flex gap-1.5 mb-3 flex-wrap shrink-0">
          {categories.map((c) => {
            const on = current?.name === c.name
            return (
              <button
                key={c.name}
                onClick={() => setActive(c.name)}
                aria-pressed={on}
                className={`relative min-h-[30px] px-3 rounded-full fs-meta transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  on ? 'bg-accent/[0.13] text-accent border border-accent/30' : 'bg-white/[0.035] text-white/45 border border-transparent hover:text-white/80 hover:bg-white/[0.07]'
                }`}
              >{c.name}</button>
            )
          })}
        </div>
      )}

      {/* 列表 */}
      <ol className={`flex-1 min-h-0 overflow-y-auto pr-1.5 mask-fade-b flex flex-col ${compact ? 'gap-1.5' : 'gap-2.5'}`}>
        {items.map((n, i) => {
          const url = n.url
          const rowPad = compact ? 'px-3 py-2' : 'px-3.5 py-2.5'
          return (
            <li key={n.title + i} className={`animate-rise-in min-h-0 ${fillRows ? 'flex-1' : ''}`} style={{ animationDelay: `${i * 55}ms` }}>
              {url ? (
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => { e.preventDefault(); openArticle(url) }}
                  className={`group flex flex-col rounded-xl bg-accent/[0.025] border border-white/[0.07] ${rowPad} ${fillRows ? 'h-full' : ''} hover:border-accent/30 hover:bg-accent/[0.055] transition-colors cursor-pointer`}
                  aria-label={`查看原文：${n.title}`}
                >
                  <NewsBody item={n} index={i} showSummary={showSummary} summaryLines={summaryLines} />
                </a>
              ) : (
                <div className={`group flex flex-col rounded-xl bg-white/[0.022] border border-white/[0.05] ${rowPad} ${fillRows ? 'h-full' : ''}`}>
                  <NewsBody item={n} index={i} showSummary={showSummary} summaryLines={summaryLines} />
                </div>
              )}
            </li>
          )
        })}
        {!items.length && <li className="text-white/30 fs-body text-center py-8">该类别暂无新闻</li>}
      </ol>
    </section>
  )
}
