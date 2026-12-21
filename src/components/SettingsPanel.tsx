import type { ReactNode } from 'react'
import type { Settings } from '../types'
import { CITY_OPTIONS } from '../services/api'
import { moduleCatalog } from '../modules/registry'
import { GRID_COLS, GRID_ROWS } from '../modules/types'

interface Props {
  settings: Settings
  open: boolean
  onClose: () => void
  onChange: (patch: Partial<Settings>) => void
  onQuit: () => void
  onFullscreen: () => void
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative w-11 h-6 rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${checked ? 'bg-accent/75 shadow-[0_0_16px_rgba(94,234,212,0.28)]' : 'bg-white/[0.13]'}`}
    >
      <span className={`absolute top-[3px] w-[18px] h-[18px] rounded-full shadow-md transition-all duration-200 ${checked ? 'left-[23px] bg-ink-950' : 'left-[3px] bg-white/75'}`} />
    </button>
  )
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 mb-3.5">
      <span className="w-1 h-3 rounded-full bg-accent/60" />
      <h3 className="card-label">{children}</h3>
    </div>
  )
}

export default function SettingsPanel({ settings, open, onClose, onChange, onQuit, onFullscreen }: Props) {
  if (!open) return null

  const mod = settings.modules
  const setModule = (key: keyof typeof mod, v: boolean) => onChange({ modules: { ...mod, [key]: v } })

  const totalCells = GRID_COLS * GRID_ROWS
  const usedCells = moduleCatalog.reduce((sum, m) => {
    if (mod[m.id] === false) return sum
    const l = settings.moduleLayout?.[m.id]
    const col = l?.col ?? m.col
    const row = l?.row ?? m.row
    return sum + col * row
  }, 0)
  const hasCustomLayout = Boolean(settings.moduleLayout && Object.keys(settings.moduleLayout).length > 0)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#03060d]/75 backdrop-blur-md animate-fade-up" onClick={onClose}>
      <div
        className="glass glass-hero w-full max-w-[460px] max-h-[88vh] overflow-y-auto p-6 xl:p-7"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="设置"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1" aria-hidden>
              <span className="w-1 h-3 rounded-full bg-accent/40" />
              <span className="w-1 h-5 rounded-full bg-accent/80" />
              <span className="w-1 h-2.5 rounded-full bg-accent/30" />
            </div>
            <h2 className="font-display text-xl font-semibold tracking-[0.16em] text-white/90">设置</h2>
          </div>
          <button onClick={onClose} aria-label="关闭设置" className="w-9 h-9 rounded-full glass-chip grid place-items-center text-white/45 hover:text-white text-xl leading-none transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent">×</button>
        </div>

        <div className="space-y-6">
          <div>
            <SectionTitle>城市</SectionTitle>
            <div className="grid grid-cols-4 gap-2">
              {CITY_OPTIONS.map((c) => {
                const on = settings.city === c.name
                return (
                  <button
                    key={c.name}
                    onClick={() => onChange({ city: c.name, latitude: c.lat, longitude: c.lon })}
                    aria-pressed={on}
                    className={`min-h-[40px] rounded-xl text-sm border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                      on ? 'bg-accent/[0.13] border-accent/40 text-accent' : 'bg-white/[0.04] border-white/[0.08] text-white/60 hover:text-white hover:bg-white/[0.08]'
                    }`}
                  >{c.name}</button>
                )
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <SectionTitle>整页刷新间隔</SectionTitle>
                <p className="text-[11px] text-white/30 mt-1">兜底重载，防长期运行卡死</p>
              </div>
              <select
                value={settings.refreshMinutes}
                onChange={(e) => onChange({ refreshMinutes: Number(e.target.value) })}
                className="bg-white/[0.06] border border-white/[0.12] rounded-xl px-3 py-2.5 min-h-[40px] text-sm text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-accent [color-scheme:dark]"
              >
                {[15, 30, 60, 120].map((m) => <option key={m} value={m} className="bg-ink-850">{m} 分钟</option>)}
              </select>
            </div>
          </div>

          {/* 布局：改为在画布上直接拖拽，这里只做引导 + 恢复默认 */}
          <div className="border-t border-white/[0.08] pt-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <SectionTitle>布局调整</SectionTitle>
              <button
                onClick={() => onChange({ moduleLayout: {}, moduleSizes: {} })}
                className="text-[10px] text-white/40 hover:text-accent border border-white/[0.09] rounded-lg px-2.5 py-1.5 transition-colors -mt-2"
              >恢复默认布局</button>
            </div>
            <div className="rounded-xl border border-accent/20 bg-accent/[0.05] px-3.5 py-3">
              <div className="flex items-start gap-2.5">
                <svg className="w-4 h-4 text-accent/80 mt-0.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 013 3L7 19l-4 1 1-4z"/></svg>
                <div>
                  <p className="text-xs text-white/80 leading-relaxed">点主界面右上角「编辑布局」（或按 <span className="font-mono text-accent/90">Ctrl + E</span>）</p>
                  <p className="text-[11px] text-white/40 mt-1 leading-relaxed">按住卡片空白处拖动换位，拖拉右下角改大小，自动按格吸附、挤开其它模块。改完点「完成」自动保存。</p>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] text-white/30">当前布局</span>
              <span className={`font-mono text-[10px] tnum ${hasCustomLayout ? 'text-accent/80' : 'text-white/40'}`}>
                {hasCustomLayout ? '已自定义' : '默认'} · 已用 {usedCells} / {totalCells} 格
              </span>
            </div>
          </div>

          <div className="border-t border-white/[0.08] pt-5 space-y-3.5">
            <SectionTitle>显示模块</SectionTitle>
            {moduleCatalog.map((m) => (
              <div key={m.id}>
                <div className="flex items-center justify-between min-h-[36px]">
                  <span className="text-sm text-white/75">{m.label}</span>
                  <Toggle checked={mod[m.id] ?? m.defaultEnabled} onChange={(v) => setModule(m.id, v)} label={`${m.label}模块`} />
                </div>
                {m.description && <p className="text-[10px] text-white/25 -mt-1.5 mb-1 leading-relaxed">{m.description}</p>}
              </div>
            ))}
          </div>

          <div className="border-t border-white/[0.08] pt-5 space-y-3.5">
            <SectionTitle>系统</SectionTitle>
            <div className="flex items-center justify-between min-h-[36px]"><span className="text-sm text-white/75">窗口置顶</span><Toggle checked={settings.alwaysOnTop} onChange={(v) => onChange({ alwaysOnTop: v })} label="窗口置顶" /></div>
            <div className="flex items-center justify-between min-h-[36px]"><span className="text-sm text-white/75">开机自启</span><Toggle checked={settings.startAtLogin} onChange={(v) => onChange({ startAtLogin: v })} label="开机自启" /></div>
            <div className="rounded-xl bg-white/[0.035] border border-white/[0.06] px-3.5 py-3">
              <p className="text-[10px] tracking-[0.14em] text-white/35 mb-1.5">新闻文件位置</p>
              <p className="text-[11px] text-accent/75 font-mono break-all">exe 同目录\data\news.md</p>
              <p className="text-[10px] text-white/25 mt-1.5 leading-relaxed">你的 Agent 覆盖此文件即可更新新闻，仪表盘每分钟自动读取</p>
            </div>
            <div className="flex gap-2.5 pt-1">
              <button onClick={onFullscreen} className="flex-1 py-2.5 min-h-[42px] rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent">切换全屏</button>
              <button onClick={onQuit} className="flex-1 py-2.5 min-h-[42px] rounded-xl bg-up/[0.12] hover:bg-up/[0.2] text-up text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-up">退出程序</button>
            </div>
          </div>
        </div>

        <p className="font-mono text-[10px] tracking-[0.14em] text-white/20 mt-6 text-center">PULSE DASHBOARD · 设置自动保存</p>
      </div>
    </div>
  )
}
