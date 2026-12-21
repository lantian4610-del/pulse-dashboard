import type { ModuleSize } from '../../types'
import { moduleBox } from '../layout'
import type { FortuneData } from './daily'

/** 宜 / 忌 单行：色块标签 + 短词列表 */
function FortuneRow({ tone, label, items }: { tone: 'good' | 'bad'; label: string; items: string[] }) {
  const badge = tone === 'good' ? 'bg-accent/10 text-accent' : 'bg-up/10 text-up'
  const dot = tone === 'good' ? 'bg-accent/70' : 'bg-up/70'

  return (
    <div className="flex items-start gap-2">
      <span className={`mt-px grid place-items-center w-[18px] h-[18px] rounded-[5px] text-[10px] font-semibold shrink-0 ${badge}`}>
        {label}
      </span>
      <div className="flex flex-col gap-1 min-w-0 pt-px">
        {items.map((item) => (
          <span key={item} className="flex items-center gap-1.5 fs-body text-white/70 leading-tight whitespace-nowrap">
            <span className={`w-1 h-1 rounded-full shrink-0 ${dot}`} />
            {item}
          </span>
        ))}
      </div>
    </div>
  )
}

/** 今日运势：按占格自适应 —— 竖长签条完整展开，小卡只留关键词与运势指数 */
export default function Fortune({ data, size }: { data: FortuneData; size: ModuleSize }) {
  const lit = Math.max(3, Math.min(5, Math.round(data.score / 20)))
  const { shape, tier, area } = moduleBox(size)

  const horizontal = shape === 'wide'
  const showLine = tier !== 'xs'
  const showYiji = area >= 6
  const showLucky = area >= 6
  const showHours = area >= 10
  const itemCap = tier === 'xs' ? 1 : 2

  const keyword = (
    <p className={`font-display fs-num leading-[1.05] tracking-[0.06em] text-amber-200/90 animate-rise-in ${horizontal ? 'shrink-0' : ''}`}>
      {data.keyword}
    </p>
  )

  const scoreRow = (
    <div className="flex items-center gap-1.5">
      <span className="font-mono fs-meta tracking-[0.22em] text-white/25">运势</span>
      <div className="flex items-center gap-1">
        {[0, 1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={`w-1.5 h-1.5 rounded-full ${i < lit ? 'bg-amber-300/85 shadow-[0_0_6px_rgba(252,211,77,0.5)]' : 'bg-white/[0.13]'}`}
          />
        ))}
        <span className="ml-1 font-mono fs-meta text-amber-200/70 tnum">{data.score}</span>
      </div>
    </div>
  )

  const yiji = showYiji && (
    <div className={`flex gap-4 ${horizontal ? 'flex-row' : 'flex-col gap-2'}`}>
      <FortuneRow tone="good" label="宜" items={data.good.slice(0, itemCap)} />
      <FortuneRow tone="bad" label="忌" items={data.bad.slice(0, itemCap)} />
    </div>
  )

  return (
    <section className="glass pad-mod relative overflow-hidden flex flex-col h-full min-h-0">
      {/* 暖金光晕：给「签」一点仪式感，不抢主体青色 */}
      <div className="pointer-events-none absolute -top-16 -right-12 w-44 h-44 rounded-full bg-amber-300/[0.08] blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-16 w-44 h-44 rounded-full bg-rose-400/[0.05] blur-3xl" />

      {/* 抬头 */}
      <div className="relative flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-1 h-3.5 rounded-full bg-amber-300/70 shrink-0" />
          <h3 className="card-label truncate">今日运势</h3>
        </div>
        <span className="font-mono fs-meta text-white/30 tnum shrink-0">
          {data.month}
          {data.day}
        </span>
      </div>

      {horizontal ? (
        /* 横条：关键词在左，签文+宜忌在右 */
        <div className="relative flex-1 min-h-0 flex items-center gap-5">
          <div className="flex flex-col gap-2 shrink-0">
            <p className="font-mono fs-meta tracking-[0.3em] text-white/25">TODAY · {data.weekday}</p>
            {keyword}
            {scoreRow}
          </div>
          <div className="flex-1 min-w-0 flex flex-col gap-2">
            {showLine && <p className="fs-body text-white/55 leading-relaxed line-clamp-2">{data.line}</p>}
            {yiji}
          </div>
        </div>
      ) : (
        /* 竖条：关键词 / 指数 / 宜忌 作为一组垂直居中 */
        <div className={`relative flex-1 min-h-0 flex flex-col justify-center ${tier === 'xs' ? 'gap-2.5' : 'gap-4 xl:gap-5'}`}>
          <div>
            <p className="font-mono fs-meta tracking-[0.3em] text-white/25 mb-1.5">TODAY · {data.weekday}</p>
            {keyword}
            {showLine && <p className="mt-2 fs-body text-white/55 leading-relaxed">{data.line}</p>}
          </div>
          {scoreRow}
          {yiji}
        </div>
      )}

      {/* 幸运色 / 幸运数字 / 吉时 */}
      {showLucky && (
        <div className="relative shrink-0 pt-2.5">
          <hr className="divider mb-2" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-white/20"
                style={{ backgroundColor: data.luckyColor.hex, boxShadow: `0 0 10px ${data.luckyColor.hex}55` }}
              />
              <span className="fs-meta text-white/40 truncate">{data.luckyColor.name}</span>
            </div>
            <span className="font-mono fs-meta text-white/30 tnum shrink-0">
              幸运 <span className="text-amber-200/70">{data.luckyNumber}</span>
            </span>
          </div>
          {showHours && (
            <div className="flex items-center justify-between gap-2 mt-1">
              <span className="font-mono fs-meta tracking-[0.22em] text-white/25">吉时</span>
              <span className="font-mono fs-meta text-white/40 tnum">{data.luckyHours}</span>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
