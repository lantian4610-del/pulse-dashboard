import { useEffect, useState } from 'react'
import type { ModuleSize } from '../../types'
import { moduleBox } from '../layout'

function useClock() {
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])
  return now
}

const WEEK = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
const DIGITS = 'clock-digits font-display font-semibold tracking-[-0.05em] leading-[0.9] fs-clock'

/** 纯时钟卡：只有时间、日期、今日进度，不含任何天气信息。
 *  按实际占格自适应：横条左右分栏、竖条上下堆叠；极小卡砍掉问候/秒/进度。 */
export default function Clock({ size }: { size: ModuleSize }) {
  const now = useClock()
  const { shape, tier, row } = moduleBox(size)

  const hh = String(now.getHours()).padStart(2, '0')
  const mm = String(now.getMinutes()).padStart(2, '0')
  const ss = String(now.getSeconds()).padStart(2, '0')
  const greeting = now.getHours() < 6 ? '夜深了' : now.getHours() < 11 ? '早上好' : now.getHours() < 14 ? '中午好' : now.getHours() < 18 ? '下午好' : '晚上好'
  const dayProgress = (now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()) / 86400

  // 横条（宽扁）：时间在左、日期进度在右；其余形态纵向堆叠
  const horizontal = shape === 'wide'
  const roomy = tier !== 'xs'
  const showGreeting = roomy && row >= 2
  const showSeconds = roomy && row >= 2
  const showProgress = roomy && row >= 2

  const dateLine = (
    <p className="fs-meta text-white/55 font-display tracking-[0.06em] whitespace-nowrap">
      {now.getFullYear()}年{now.getMonth() + 1}月{now.getDate()}日
      <span className="text-white/20 mx-2">/</span>
      {WEEK[now.getDay()]}
    </p>
  )

  const progressBar = showProgress && (
    <div className="mt-2.5 w-full">
      <div className="flex items-center justify-between font-mono fs-meta tracking-[0.14em] text-white/30 mb-1">
        <span>今日进度</span>
        <span className="tnum text-accent/60">{(dayProgress * 100).toFixed(1)}%</span>
      </div>
      <div className="h-[3px] rounded-full bg-white/[0.07] overflow-hidden">
        <div className="h-full rounded-full bg-gradient-to-r from-accent/35 to-accent shadow-[0_0_10px_rgba(94,234,212,0.5)] transition-[width] duration-1000 ease-linear" style={{ width: `${dayProgress * 100}%` }} />
      </div>
    </div>
  )

  return (
    <section className="glass glass-hero relative overflow-hidden pad-mod h-full flex flex-col">
      <div className="pointer-events-none absolute -top-20 -right-16 w-56 h-56 rounded-full bg-accent/[0.07] blur-3xl" />

      {showGreeting && (
        <div className="relative flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-1 h-5 rounded-full bg-accent/80 shadow-[0_0_14px_rgba(94,234,212,0.5)]" />
            <div>
              <h2 className="font-display fs-body tracking-[0.2em] text-white/85 leading-none">{greeting}</h2>
              <p className="font-mono fs-meta tracking-[0.18em] text-white/30 mt-1">LOCAL TIME · UTC+8</p>
            </div>
          </div>
        </div>
      )}

      <div
        className={`relative flex-1 min-h-0 flex ${
          horizontal
            ? 'flex-row items-center justify-between gap-6'
            : 'flex-col justify-center'
        }`}
      >
        <div className="flex items-end gap-1.5 min-w-0">
          <span className={DIGITS}>{hh}</span>
          <span className={`text-accent animate-breathe ${DIGITS}`}>:</span>
          <span className={DIGITS}>{mm}</span>
          {showSeconds && <span className="font-mono fs-meta text-white/35 tnum mb-1 ml-0.5">:{ss}</span>}
        </div>

        <div className={horizontal ? 'shrink-0 text-right' : 'mt-2'}>
          {dateLine}
          {progressBar}
        </div>
      </div>
    </section>
  )
}
