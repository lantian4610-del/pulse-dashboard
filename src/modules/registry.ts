import type { DashboardModule } from './types'

/**
 * ═══════════════════════════════════════════════════════════════════
 *  模块自动发现
 * ═══════════════════════════════════════════════════════════════════
 *
 *  Vite 在构建时扫描各模块目录下的 index.tsx，把每个目录当作一个模块。
 *  新增模块：只要建一个目录并导出 { meta, Component }，无需改这里。
 *  移除模块：删掉目录即可。
 *
 *  排序规则：按 meta.order，再按 id 兜底（决定网格里的先后位置）。
 */
const modules = import.meta.glob<{ default: DashboardModule }>('./*/index.tsx', { eager: true })

export const registry: DashboardModule[] = Object.entries(modules)
  .map(([, mod]) => mod.default)
  .filter((m): m is DashboardModule => Boolean(m && m.meta && m.Component))
  .sort((a, b) => {
    const oa = a.meta.order ?? 100
    const ob = b.meta.order ?? 100
    if (oa !== ob) return oa - ob
    return a.meta.id.localeCompare(b.meta.id)
  })

/** 供设置面板使用：模块清单（含开关、默认尺寸所需信息） */
export const moduleCatalog = registry.map((m) => ({
  id: m.meta.id,
  label: m.meta.label,
  description: m.meta.description,
  col: m.meta.col,
  row: m.meta.row,
  defaultEnabled: m.meta.defaultEnabled ?? true,
}))
