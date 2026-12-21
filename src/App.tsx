import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import GridLayout, { WidthProvider, type Layout } from 'react-grid-layout'
import 'react-grid-layout/css/styles.css'
import 'react-resizable/css/styles.css'
import type { ModuleLayout, ModuleSize, Settings } from './types'
import { registry } from './modules/registry'
import { GRID_COLS, GRID_ROWS } from './modules/types'
import type { DashboardModule, ModuleProps } from './modules/types'
import SettingsPanel from './components/SettingsPanel'

/**
 * 仪表盘外壳 (App Shell)
 * ─────────────────────────────────────────────────────────────
 * 这里不认识任何具体模块。它只做四件事：
 *   1. 维护全局设置（城市/刷新间隔/模块开关/模块布局）
 *   2. 从 registry 读模块清单，摆进统一 12×8 可拖拽栅格
 *   3. 提供「编辑布局」模式：拖动换位、拖拉边角改大小，按格吸附、自动紧凑
 *   4. 提供快捷键与设置面板
 * 新增 / 删除模块：只需增删 src/modules/<id>/ 目录，本文件无需改动。
 */

const Grid = WidthProvider(GridLayout)

/** 栅格间距（像素）。与 index.css 的视觉间距保持一致 */
const MARGIN: [number, number] = [10, 10]

/** 用注册表的默认开关与默认布局补全 settings（兼容旧配置 + 新模块） */
function withModuleDefaults(s: Settings): Settings {
  const modules = { ...(s.modules || {}) }
  const moduleLayout = { ...(s.moduleLayout || {}) }
  for (const m of registry) {
    if (modules[m.meta.id] === undefined) {
      modules[m.meta.id] = m.meta.defaultEnabled ?? true
    }
    if (!moduleLayout[m.meta.id]) {
      moduleLayout[m.meta.id] = {
        x: m.meta.x ?? 0,
        y: m.meta.y ?? 0,
        col: m.meta.col,
        row: m.meta.row,
      }
    }
  }
  return { ...s, modules, moduleLayout }
}

const FALLBACK_SETTINGS: Settings = withModuleDefaults({
  city: '武汉',
  latitude: 30.5928,
  longitude: 114.3055,
  alwaysOnTop: true,
  startAtLogin: true,
  refreshMinutes: 30,
  modules: {},
})

/** settings.moduleLayout → react-grid-layout 的 Layout[]（只保留开启的模块） */
function toLayouts(s: Settings, visibleIds: Set<string>): Layout[] {
  return registry
    .filter((m) => visibleIds.has(m.meta.id))
    .map((m) => {
      const l: ModuleLayout = s.moduleLayout?.[m.meta.id] ?? {
        x: m.meta.x ?? 0, y: m.meta.y ?? 0, col: m.meta.col, row: m.meta.row,
      }
      return {
        i: m.meta.id,
        x: Math.min(Math.max(0, l.x), GRID_COLS - 1),
        y: Math.max(0, l.y),
        w: Math.min(Math.max(1, l.col), GRID_COLS),
        h: Math.min(Math.max(1, l.row), GRID_ROWS),
        minW: 1,
        minH: 1,
        maxW: GRID_COLS,
        maxH: GRID_ROWS,
      }
    })
}

/** react-grid-layout 的 Layout[] → settings.moduleLayout（保留被关闭模块的原布局） */
function fromLayouts(next: Layout[], prev?: Record<string, ModuleLayout>): Record<string, ModuleLayout> {
  const out: Record<string, ModuleLayout> = { ...(prev || {}) }
  for (const l of next) {
    out[l.i] = { x: l.x, y: l.y, col: l.w, row: l.h }
  }
  return out
}

/** 单个模块槽位：内容交给模块 Component，外壳只负责可拖拽的容器 */
function ModuleSlot({ module, props, editing, size }: {
  module: DashboardModule
  props: Omit<ModuleProps, 'size'>
  editing: boolean
  size: ModuleSize
}) {
  const Comp = module.Component
  return (
    <div className={`module-slot h-full min-h-0 min-w-0 ${editing ? 'slot-editing' : ''}`}>
      {editing && (
        <div className="slot-drag-badge pointer-events-none" aria-hidden>
          <svg viewBox="0 0 24 24" className="w-3 h-3" fill="currentColor">
            <circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/>
            <circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/>
            <circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/>
          </svg>
          <span className="font-mono text-[9px] tracking-wider">{module.meta.label}</span>
        </div>
      )}
      <Comp {...props} size={size} />
    </div>
  )
}

export default function App() {
  const [settings, setSettings] = useState<Settings>(FALLBACK_SETTINGS)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [clock, setClock] = useState(new Date())
  const [gridH, setGridH] = useState(0)
  const gridWrapRef = useRef<HTMLDivElement>(null)

  // 布局草稿：编辑时即时反映拖拽，完成后写回 settings 持久化
  const visibleModules = useMemo(
    () => registry.filter((m) => settings.modules[m.meta.id] !== false),
    [settings.modules]
  )
  const visibleIds = useMemo(() => new Set(visibleModules.map((m) => m.meta.id)), [visibleModules])
  const [draftLayouts, setDraftLayouts] = useState<Layout[]>(() => toLayouts(FALLBACK_SETTINGS, visibleIds))

  // settings 里布局变化时（含首次加载 / 恢复默认），同步到草稿
  useEffect(() => {
    setDraftLayouts(toLayouts(settings, visibleIds))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.moduleLayout, visibleIds])

  useEffect(() => {
    window.desktop?.getSettings?.()
      .then((s) => s && setSettings(withModuleDefaults(s)))
      .catch(() => {})
  }, [])
  useEffect(() => {
    const t = setInterval(() => setClock(new Date()), 60_000)
    return () => clearInterval(t)
  }, [])

  // 测量网格容器高度，反推 rowHeight，让 8 行正好填满（每格接近正方形）
  useLayoutEffect(() => {
    const el = gridWrapRef.current
    if (!el) return
    const measure = () => setGridH(el.clientHeight)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const rowHeight = gridH > 0 ? Math.max(24, (gridH - (GRID_ROWS - 1) * MARGIN[1]) / GRID_ROWS) : 100

  const patchSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch }
      window.desktop?.setSettings?.(patch).catch(() => {})
      return next
    })
  }, [])

  // 拖拽/缩放结束：把草稿写回 settings（合并，保留被关闭模块的原布局）
  const onLayoutChange = useCallback((layout: Layout[]) => {
    setDraftLayouts(layout)
    if (!editMode) return
    patchSettings({ moduleLayout: fromLayouts(layout, settings.moduleLayout) })
  }, [editMode, patchSettings, settings.moduleLayout])

  // 进入编辑模式时以当前持久化布局为准重置草稿，退出时确保最后状态写回
  const enterEdit = useCallback(() => {
    setDraftLayouts(toLayouts(settings, visibleIds))
    setEditMode(true)
  }, [settings, visibleIds])
  const exitEdit = useCallback(() => {
    patchSettings({ moduleLayout: fromLayouts(draftLayouts, settings.moduleLayout) })
    setEditMode(false)
  }, [draftLayouts, patchSettings, settings.moduleLayout])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === ',') { e.preventDefault(); setSettingsOpen((v) => !v) }
      if (e.ctrlKey && e.key.toLowerCase() === 'e') { e.preventDefault(); editMode ? exitEdit() : enterEdit() }
      if (e.key === 'Escape') {
        if (settingsOpen) setSettingsOpen(false)
        else if (editMode) exitEdit()
      }
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'f') window.desktop?.toggleFullscreen?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [editMode, enterEdit, exitEdit, settingsOpen])

  // 每个模块的当前实际占格（拖拽缩放后即为新值），供模块按尺寸自适应排版
  const sizeById = useMemo(() => {
    const map: Record<string, ModuleSize> = {}
    for (const l of draftLayouts) map[l.i] = { col: l.w, row: l.h }
    return map
  }, [draftLayouts])

  const moduleProps = { settings, clock, patchSettings }

  return (
    <div className="relative w-full h-full p-4 sm:p-5 xl:p-8 overflow-y-auto lg:overflow-hidden">
      <div className="ambient" aria-hidden>
        <div className="orb w-[30vw] h-[30vw] bg-accent/20 top-[-8%] left-[5%] animate-drift" />
        <div className="orb w-[26vw] h-[26vw] bg-indigo-500/20 bottom-[-10%] right-[2%] animate-drift" style={{ animationDelay: '-6s' }} />
      </div>

      <div className="relative min-h-full lg:h-full flex flex-col gap-3.5 xl:gap-5 max-w-[2200px] mx-auto">
        {/* ── 顶栏 ── */}
        <header className="flex items-center justify-between px-1 shrink-0 min-h-[44px]">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1" aria-hidden>
              <span className="w-1 h-3.5 rounded-full bg-accent/45" />
              <span className="w-1 h-5 rounded-full bg-accent/75" />
              <span className="w-1 h-2.5 rounded-full bg-accent/35" />
            </div>
            <span className="font-display text-[15px] font-semibold tracking-[0.34em] text-white/90">PULSE</span>
            <span className="h-3 w-px bg-white/15" />
            <span className="text-[11px] text-white/35 tracking-wider hidden sm:inline">工作室操作台</span>
          </div>
          <div className="flex items-center gap-2.5 sm:gap-4">
            <div className="glass-chip hidden md:flex items-center gap-2 rounded-full px-3 py-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-accent animate-breathe shadow-[0_0_10px_#5eead4]" />
              <span className="font-mono text-[10px] tracking-[0.18em] text-white/45">SYSTEM ONLINE</span>
            </div>
            <button
              onClick={() => (editMode ? exitEdit() : enterEdit())}
              aria-label={editMode ? '完成布局编辑' : '编辑布局'}
              title="编辑模式：拖动卡片换位，拖拉右下角改大小（Ctrl+E）"
              className={`h-10 rounded-full px-4 flex items-center gap-2 text-xs tracking-wider transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                editMode
                  ? 'bg-accent/90 text-ink-950 shadow-[0_0_24px_rgba(94,234,212,0.45)]'
                  : 'glass text-white/60 hover:text-accent hover:border-accent/35'
              }`}
            >
              {editMode ? (
                <><svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M5 13l4 4L19 7"/></svg>完成</>
              ) : (
                <><svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 013 3L7 19l-4 1 1-4z"/></svg>编辑布局</>
              )}
            </button>
            <button onClick={() => setSettingsOpen(true)} aria-label="打开设置" className="w-10 h-10 rounded-full glass grid place-items-center text-white/55 hover:text-accent hover:border-accent/35 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent">
              <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.34 1.88l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.7 1.7 0 00-1.88-.34 1.7 1.7 0 00-1 1.56V21a2 2 0 11-4 0v-.09a1.7 1.7 0 00-1.11-1.56 1.7 1.7 0 00-1.88.34l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.7 1.7 0 00.34-1.88 1.7 1.7 0 00-1.56-1H3a2 2 0 110-4h.09A1.7 1.7 0 004.65 8.9a1.7 1.7 0 00-.34-1.88l-.06-.06a2 2 0 112.83-2.83l.06.06a1.7 1.7 0 001.88.34H9a1.7 1.7 0 001-1.56V3a2 2 0 114 0v.09a1.7 1.7 0 001 1.56 1.7 1.7 0 001.88-.34l.06-.06a2 2 0 112.83 2.83l-.06.06a1.7 1.7 0 00-.34 1.88V9a1.7 1.7 0 001.56 1H21a2 2 0 110 4h-.09a1.7 1.7 0 00-1.51 1z"/></svg>
            </button>
          </div>
        </header>

        {editMode && (
          <div className="edit-hint shrink-0 flex items-center justify-center gap-2 rounded-full border border-accent/25 bg-accent/[0.07] px-4 py-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-accent/80 shadow-[0_0_8px_#5eead4]" />
            <span className="text-[11px] text-accent/85 tracking-wide">编辑模式：按住卡片空白处拖动换位 · 拖拉右下角改大小 · 自动按格吸附排布</span>
          </div>
        )}

        <main className="flex-1 min-h-0" ref={gridWrapRef}>
          <Grid
            className={`dashboard-grid-rgl ${editMode ? 'rgl-editing' : ''}`}
            layout={draftLayouts}
            cols={GRID_COLS}
            rowHeight={rowHeight}
            margin={MARGIN}
            containerPadding={[0, 0]}
            isDraggable={editMode}
            isResizable={editMode}
            draggableCancel="button, a, input, select, [role='switch'], .no-drag"
            compactType="vertical"
            preventCollision={false}
            useCSSTransforms
            resizeHandles={['se']}
            onLayoutChange={onLayoutChange}
          >
            {visibleModules.map((m) => (
              <div key={m.meta.id} className="rgl-item">
                <ModuleSlot
                  module={m}
                  props={moduleProps}
                  editing={editMode}
                  size={sizeById[m.meta.id] ?? { col: m.meta.col, row: m.meta.row }}
                />
              </div>
            ))}
          </Grid>
        </main>

        <footer className="px-1 flex justify-between items-center gap-4 min-h-[22px] shrink-0">
          <span className="flex items-center gap-2">
            <span className="w-1 h-1 rounded-full bg-white/25" />
            <span className="font-mono text-[10px] tracking-[0.16em] text-white/25">PULSE DASHBOARD · 12×8 GRID</span>
          </span>
          <span className="font-mono text-[10px] tracking-wider text-white/20 tnum hidden sm:inline">Ctrl + E 编辑布局&nbsp;&nbsp;·&nbsp;&nbsp;Ctrl + , 设置&nbsp;&nbsp;·&nbsp;&nbsp;Ctrl + Shift + F 全屏</span>
        </footer>
      </div>

      <SettingsPanel
        settings={settings}
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onChange={patchSettings}
        onQuit={() => window.desktop?.quit?.()}
        onFullscreen={() => window.desktop?.toggleFullscreen?.()}
      />
    </div>
  )
}
