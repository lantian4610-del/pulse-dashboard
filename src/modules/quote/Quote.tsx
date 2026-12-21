import type { ModuleSize, QuoteData } from '../../types'
import { moduleBox } from '../layout'

/** 每日一言：按占格自适应 —— 小卡只留正文本体，横条卡作者右对齐 */
export default function Quote({ data, size }: { data: QuoteData | null; size: ModuleSize }) {
  const { shape, tier } = moduleBox(size)
  const horizontal = shape === 'wide'
  const showMark = tier !== 'xs'
  const showMeta = tier !== 'xs'

  const body = data ? (
    <p className="fs-lead text-white/85 font-display tracking-wide line-clamp-6">
      {data.text}
    </p>
  ) : (
    <div className="animate-pulse text-white/30 fs-body">正在加载一言…</div>
  )

  const meta = data && showMeta && (
    <p className="fs-meta text-white/40 tracking-wide whitespace-nowrap">
      — {data.author}{data.source ? ` · ${data.source}` : ''}
    </p>
  )

  return (
    <section className="glass pad-mod relative overflow-hidden flex flex-col h-full min-h-0 justify-center">
      <div className="pointer-events-none absolute -bottom-20 -right-16 w-56 h-56 rounded-full bg-indigo-400/[0.08] blur-3xl" />
      {showMark && (
        <span className="pointer-events-none absolute top-1 left-4 font-display fs-hero leading-none text-accent/[0.13] select-none">“</span>
      )}

      <div className={`relative animate-rise-in ${showMark ? 'pl-4' : ''} ${horizontal ? 'flex items-center gap-5' : ''}`}>
        <div className="min-w-0 flex-1">{body}</div>
        {meta && (
          <div className={`flex items-center gap-3 ${horizontal ? 'shrink-0' : 'mt-3'}`}>
            {!horizontal && <span className="w-8 h-px bg-accent/45" />}
            {meta}
          </div>
        )}
      </div>
    </section>
  )
}
