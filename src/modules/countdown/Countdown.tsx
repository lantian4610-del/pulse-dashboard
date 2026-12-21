import type { ModuleSize } from '../../types'
import { moduleBox } from '../layout'
import type { Countdown as C } from '../../services/api'

/** 节日倒计时：按占格自适应 —— 横条卡横排、小卡只留最近一个 */
export default function Countdown({ items, size }: { items: C[]; size: ModuleSize }) {
  const { shape, tier } = moduleBox(size)
  const horizontal = shape === 'wide'
  const limit = tier === 'xs' ? 1 : tier === 'sm' ? 3 : items.length
  const shown = items.slice(0, limit)

  return (
    <section className="glass pad-mod h-full flex flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-2 shrink-0 mb-1.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-1 h-3.5 rounded-full bg-accent/70 shrink-0" />
          <h3 className="card-label truncate">节日倒计时</h3>
        </div>
        {items.length > 0 && (
          <span className="font-mono fs-meta tracking-[0.16em] text-white/25 shrink-0">NEXT {shown.length}</span>
        )}
      </div>

      {shown.length ? (
        <div className={`flex-1 min-h-0 flex justify-around ${horizontal ? 'flex-row items-center gap-3' : 'flex-col'}`}>
          {shown.map((c) => (
            horizontal ? (
              <div key={c.name} className="flex flex-col items-center gap-1 min-w-0 flex-1">
                <p className="fs-meta text-white/80 font-display tracking-wide truncate max-w-full">{c.name}</p>
                <div className="flex items-baseline gap-1">
                  <span className="font-display fs-num text-accent tnum leading-none">{c.days}</span>
                  <span className="fs-meta text-white/30">天</span>
                </div>
                <p className="font-mono fs-meta text-white/25 tnum truncate max-w-full">{c.date}</p>
              </div>
            ) : (
              <div key={c.name} className="flex items-center justify-between gap-3 py-1 border-b border-white/[0.055] last:border-0 min-h-0">
                <div className="min-w-0">
                  <p className="fs-body text-white/80 font-display tracking-wide truncate">{c.name}</p>
                  <p className="font-mono fs-meta text-white/25 tnum mt-0.5">{c.date}</p>
                </div>
                <div className="flex items-baseline gap-1 shrink-0">
                  <span className="font-display fs-num text-accent tnum leading-none">{c.days}</span>
                  <span className="fs-meta text-white/30">天</span>
                </div>
              </div>
            )
          ))}
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center text-white/25 fs-body">近期无节日</div>
      )}

      {tier !== 'xs' && (
        <p className="fs-meta text-white/20 mt-1.5 shrink-0 border-t border-white/[0.05] pt-1.5 truncate">生日旺季 · 提前排产</p>
      )}
    </section>
  )
}
