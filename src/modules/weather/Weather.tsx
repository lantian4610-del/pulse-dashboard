import type { ModuleSize, WeatherData } from '../../types'
import { weatherCodeText } from '../../services/api'
import { moduleBox } from '../layout'

function hourLabel(iso: string) {
  return iso.slice(11, 13) + ':00'
}
function dayLabel(iso: string, i: number) {
  if (i === 0) return '今天'
  if (i === 1) return '明天'
  return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][new Date(iso + 'T00:00:00').getDay()]
}

/** 克制的线性天气图标：只描边，靠 accent 微微发光 */
function WeatherIcon({ code, isDay }: { code: number; isDay: boolean }) {
  const snow = code >= 71 && code <= 75
  const rain = ((code >= 51 && code <= 82) || code >= 95) && !snow
  const cloud = code >= 2 && code <= 48
  return (
    <div className="relative w-11 h-11 xl:w-12 xl:h-12 shrink-0 grid place-items-center" aria-hidden>
      <span className="absolute inset-1 rounded-full bg-accent/[0.09] blur-xl" />
      <svg className="relative w-7 h-7 xl:w-8 xl:h-8 text-accent/85" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        {code === 0 && isDay && (
          <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>
        )}
        {code === 0 && !isDay && <path d="M20.5 14.8A8.5 8.5 0 019.2 3.5a8.5 8.5 0 1011.3 11.3z" />}
        {(code === 1 || (!cloud && !rain && !snow && code !== 0)) && (
          <><circle cx="8" cy="8" r="3" /><path d="M8 1.5v1M8 13.5v1M1.5 8h1M13.5 8h1M3.4 3.4l.7.7M11.9 11.9l.7.7M3.4 12.6l.7-.7M11.9 4.1l.7-.7" /><path d="M6 19h10a3.5 3.5 0 000-7 5 5 0 00-9.6 1.2A3 3 0 006 19z" /></>
        )}
        {cloud && !rain && !snow && <path d="M6 18h11a3.5 3.5 0 000-7 5.5 5.5 0 00-10.5 1.3A3 3 0 006 18z" />}
        {(rain || snow) && (
          <>
            <path d="M6 15h11a3.5 3.5 0 000-7 5.5 5.5 0 00-10.5 1.3A3 3 0 006 15z" />
            {rain && <path d="M8.5 18l-1 3M13 18l-1 3M17.5 18l-1 3" />}
            {snow && <path d="M9 19.5h.01M13.5 21.5h.01M17 19.5h.01" strokeWidth="2.4" />}
          </>
        )}
      </svg>
    </div>
  )
}

function MiniMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass-chip rounded-lg px-2 py-1.5 min-w-0">
      <p className="fs-meta tracking-[0.12em] text-white/35 mb-0.5">{label}</p>
      <p className="font-mono fs-body tnum text-white/85 leading-tight whitespace-nowrap">{value}</p>
    </div>
  )
}

/** 天气单卡：当前实况 + 12 小时降水 + 7 天预报，天气信息只此一处。
 *  按占格自适应：横条左右分栏、竖向卡才铺开预报；小卡逐级砍掉次要件。 */
export default function Weather({ data, city, error, size }: {
  data: WeatherData | null
  city: string
  error: string | null
  size: ModuleSize
}) {
  const { shape, tier, col, row, area } = moduleBox(size)

  const horizontal = shape === 'wide'
  const showDesc = tier !== 'xs'
  const showMetrics = tier !== 'xs'
  // 12 小时 / 7 天需要纵向空间，横条卡没有
  const showHourly = !horizontal && row >= 3 && col >= 3
  const showDaily = !horizontal && row >= 4
  const dayCount = area >= 14 ? 7 : area >= 8 ? 5 : 3
  const hourCount = col >= 6 ? 12 : col >= 4 ? 8 : col >= 3 ? 6 : 4

  if (!data) {
    return (
      <section className="glass pad-mod h-full flex flex-col min-h-0">
        <div className="card-label mb-3">天气实况</div>
        <div className="flex-1 flex items-center justify-center gap-3 text-white/40 animate-pulse fs-body">
          <span className="w-1.5 h-1.5 rounded-full bg-accent/60 animate-breathe" />
          {error ? `天气暂不可用 · ${error}` : '正在获取天气…'}
        </div>
      </section>
    )
  }

  const lo = Math.min(...data.daily.min)
  const hi = Math.max(...data.daily.max)
  const span = Math.max(1, hi - lo)

  const metrics = showMetrics && (
    <div className={horizontal
      ? 'grid grid-cols-3 gap-1.5 w-[46%] shrink-0'
      : 'grid grid-cols-3 gap-1.5 shrink-0 mt-2.5'}>
      <MiniMetric label="体感" value={`${Math.round(data.apparent)}°`} />
      <MiniMetric label="湿度" value={`${data.humidity}%`} />
      <MiniMetric label="风速" value={`${Math.round(data.wind)}`} />
    </div>
  )

  return (
    <section className="glass pad-mod relative overflow-hidden flex flex-col h-full min-h-0">
      {/* 抬头 */}
      <div className="flex items-center justify-between gap-2 shrink-0 mb-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-1 h-3.5 rounded-full bg-accent/70 shrink-0" />
          <h3 className="card-label truncate">天气实况</h3>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <span className="fs-meta text-white/55">{city}</span>
          {!horizontal && showDaily && <span className="font-mono fs-meta tracking-[0.16em] text-white/25">12H / 7D</span>}
        </div>
      </div>

      {/* 实况（+ 横条时指标在右）；没有预报区时让实况撑满，避免下方空一大块 */}
      <div className={
        horizontal
          ? 'flex items-center justify-between gap-4 min-w-0 flex-1'
          : showDaily || showHourly
            ? ''
            : 'flex-1 min-h-0 flex flex-col justify-center'
      }>
        <div className="shrink-0 flex items-center gap-3 min-w-0">
          <span className="font-display font-semibold fs-hero tnum tracking-[-0.04em] text-white/95">
            {Math.round(data.temperature)}<span className="text-[0.5em] align-top text-white/55 ml-0.5">°</span>
          </span>
          {showDesc && (
            <div className={`min-w-0 ${horizontal ? 'shrink-0' : 'flex-1'}`}>
              <p className="fs-body font-display text-white/90 leading-tight truncate">{weatherCodeText(data.code)}</p>
              <p className="fs-meta text-white/40 mt-1 tracking-wide">{data.isDay ? '白天' : '夜间'}实况</p>
            </div>
          )}
          <WeatherIcon code={data.code} isDay={data.isDay} />
        </div>
        {metrics}
      </div>

      {showHourly && (
        <>
          <hr className="divider my-2.5 shrink-0" />
          <div className="shrink-0">
            <div className="flex items-baseline justify-between mb-1.5">
              <h4 className="fs-meta tracking-[0.16em] text-white/50 font-display">未来 12 小时</h4>
              <span className="fs-meta text-white/25">降水概率</span>
            </div>
            <div className="flex gap-1 overflow-hidden mask-fade-x">
              {data.hourly.time.slice(0, hourCount).map((t, i) => {
                const pop = data.hourly.pop[i] ?? 0
                return (
                  <div key={t} className="flex flex-col items-center gap-0.5 min-w-0 flex-1">
                    <span className="fs-meta text-white/35 tnum">{hourLabel(t)}</span>
                    <span className="font-mono fs-meta tnum text-white/85">{Math.round(data.hourly.temp[i])}°</span>
                    <div className="w-full h-[3px] rounded-full bg-white/[0.08] overflow-hidden" title={`降水概率 ${pop}%`}>
                      <div className="h-full rounded-full bg-gradient-to-r from-accent/40 to-accent/90" style={{ width: `${pop}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </>
      )}

      {showDaily && (
        <>
          <hr className="divider my-2.5 shrink-0" />
          <div className="flex-1 min-h-0 flex flex-col">
            <div className="flex items-baseline justify-between mb-1 shrink-0">
              <h4 className="fs-meta tracking-[0.16em] text-white/50 font-display">未来 7 天</h4>
              <span className="fs-meta text-white/25">高 / 低</span>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto pr-1 no-scrollbar flex flex-col">
              {data.daily.time.slice(0, dayCount).map((t, i) => {
                const min = data.daily.min[i]
                const max = data.daily.max[i]
                const left = ((min - lo) / span) * 100
                const width = Math.max(8, ((max - min) / span) * 100)
                return (
                  <div key={t} className="grid grid-cols-[2.6em_minmax(0,1fr)_auto] items-center gap-2 flex-1 min-h-[20px]">
                    <span className={`font-display fs-meta tracking-wide ${i === 0 ? 'text-accent' : 'text-white/70'}`}>{dayLabel(t, i)}</span>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="fs-meta text-white/40 truncate shrink-0 w-[4.2em]">{weatherCodeText(data.daily.code[i])}</span>
                      <div className="relative h-[3px] flex-1 rounded-full bg-white/[0.07] overflow-hidden">
                        <div className="absolute h-full rounded-full bg-gradient-to-r from-accent/35 to-accent/80" style={{ left: `${left}%`, width: `${width}%` }} />
                      </div>
                    </div>
                    <span className="font-mono fs-meta tnum whitespace-nowrap">
                      <span className="text-white/90">{Math.round(max)}°</span>
                      <span className="text-white/30"> / {Math.round(min)}°</span>
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </>
      )}
    </section>
  )
}
