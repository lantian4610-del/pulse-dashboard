import type { ComponentType } from 'react'
import type { ModuleSize, Settings } from '../types'

/**
 * ═══════════════════════════════════════════════════════════════════
 *  模块契约 (Module Contract) — 仪表盘模块化的核心
 * ═══════════════════════════════════════════════════════════════════
 *
 *  一个模块 = 一个自包含目录 src/modules/<id>/，其中 index.tsx
 *  默认导出一个符合 DashboardModule 的对象 { meta, Component }。
 *
 *  只要目录建好、导出正确，registry.ts 会自动发现它，
 *  App 和设置面板会自动接入 —— 无需改动任何外壳代码。
 *
 *  所有模块落在同一张 GRID_COLS × GRID_ROWS 网格里，
 *  meta.col / meta.row 是默认占格数，用户可在设置里按格覆盖。
 *
 *  详细的开发规格（含示例、布局规则、IPC 能力）见项目根目录：
 *  模块开发规格书.md
 */

/** 统一栅格：12 列是前端栅格系统惯例；8 行让 3:2 屏上的格子接近正方形 */
export const GRID_COLS = 12
export const GRID_ROWS = 8

/** 模块元信息 —— 决定"这个模块是谁、默认占多大、默认开不开" */
export interface ModuleMeta {
  /** 唯一 id，同时作为 settings.modules / settings.moduleSizes 的 key。小写英文+短横线 */
  id: string
  /** 设置面板里显示的中文名 */
  label: string
  /** 一句话说明这个模块做什么（显示在设置面板） */
  description?: string
  /** 默认宽度，单位为「格」，1 ~ GRID_COLS */
  col: number
  /** 默认高度，单位为「格」，1 ~ GRID_ROWS */
  row: number
  /** 默认左上角横坐标，0 ~ GRID_COLS-1。可编辑拖拽覆盖 */
  x?: number
  /** 默认左上角纵坐标，0 ~ GRID_ROWS-1。可编辑拖拽覆盖 */
  y?: number
  /** 网格内的排列顺序（仅用于生成默认布局时的回填），数字越小越靠前。默认 100 */
  order?: number
  /** 默认是否启用。若 settings 里没有该 id 的开关，用这个值 */
  defaultEnabled?: boolean
}

/**
 * 传给每个模块 Component 的 props —— 外壳提供的共享能力。
 * 模块自管数据获取（用 src/hooks 和 window.desktop），只从外壳拿这些只读上下文。
 */
export interface ModuleProps {
  /** 当前设置（城市、刷新间隔、各模块开关、各模块尺寸等） */
  settings: Settings
  /** 当前时间对象，每分钟更新。需要"按分钟变"的模块用它 */
  clock: Date
  /** 修改设置（模块内部若需写入全局设置时用） */
  patchSettings: (patch: Partial<Settings>) => void
  /**
   * 当前实际占格（单位「格」）。用户拖拽缩放后可能与 meta 默认值不同。
   * 用它配合 layout.ts 的 moduleBox() 决定信息量与排版方向 —— 见规格书第 4 节。
   */
  size: ModuleSize
}

/** 一个完整的模块定义 */
export interface DashboardModule {
  meta: ModuleMeta
  Component: ComponentType<ModuleProps>
}
