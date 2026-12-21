import type { ModuleSize } from '../types'

/**
 * ═══════════════════════════════════════════════════════════════════
 *  模块尺寸感知 (Size Awareness)
 * ═══════════════════════════════════════════════════════════════════
 *
 *  模块被拖拽缩放后，实际占格可能和 meta 里的默认值差很多。
 *  外壳会把自己当前的真实占格通过 props.size 传进来，模块据此决定：
 *    - 放多少信息（条数 / 是否显示次要项）
 *    - 主轴方向（竖条往下堆、横条左右分栏）
 *  字号和内边距则交给 index.css 的容器查询工具类自动缩放。
 *
 *  单位一律是「格」，不是像素。判定阈值见 模块开发规格书.md 第 4 节。
 */

/** 形态 —— 决定主轴方向与分栏方式 */
export type ModuleShape = 'tall' | 'square' | 'wide' | 'block'

/** 档位 —— 决定信息量与字号层级 */
export type ModuleTier = 'xs' | 'sm' | 'md' | 'lg'

export interface ModuleBox extends ModuleSize {
  /** 面积，单位「格²」 */
  area: number
  /** 宽高比 col / row，≈1 为方形（12×8 网格下每格接近正方形，故比值即真实宽高比） */
  ratio: number
  shape: ModuleShape
  tier: ModuleTier
}

/**
 * 由占格数推导形态与档位。
 *
 * 形状优先看「短边 + 面积」：只要短边 ≥ 4 格且面积 ≥ 20 格²，就是大区块，
 * 哪怕它是竖长的（如 5×8 的新闻卡）也不该按「细竖条」压缩信息。
 */
export function moduleBox(size: ModuleSize): ModuleBox {
  const col = Math.max(1, size.col)
  const row = Math.max(1, size.row)
  const area = col * row
  const ratio = col / row

  const shape: ModuleShape =
    Math.min(col, row) >= 4 && area >= 20
      ? 'block'
      : ratio <= 0.8
        ? 'tall'
        : ratio >= 1.9
          ? 'wide'
          : 'square'

  const tier: ModuleTier = area <= 4 ? 'xs' : area <= 9 ? 'sm' : area <= 20 ? 'md' : 'lg'

  return { col, row, area, ratio, shape, tier }
}

/** 按档位取一个值，写信息量上限时不用满地三元表达式 */
export function byTier<T>(tier: ModuleTier, map: Record<ModuleTier, T>): T {
  return map[tier]
}
