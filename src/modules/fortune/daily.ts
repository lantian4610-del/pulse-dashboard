/**
 * 今日运势 —— 纯本地确定性生成。
 * 同一天结果固定（不联网、不随机漂移），跨零点自动切换。
 * 算法：日期字符串 → FNV-1a 哈希 → 从固定池里稳定取词。
 */

export interface LuckyColor {
  name: string
  hex: string
}

export interface FortuneData {
  /** 2026-12-13 */
  dateKey: string
  /** 12月 */
  month: string
  /** 13 */
  day: string
  /** 周日 */
  weekday: string
  /** 今日关键词，如「稳」 */
  keyword: string
  /** 与关键词配套的一句签文 */
  line: string
  /** 宜 */
  good: string[]
  /** 忌 */
  bad: string[]
  luckyColor: LuckyColor
  /** 1-9 */
  luckyNumber: number
  /** 今日运势指数 60-95 */
  score: number
  /** 吉时，如 09:00–11:00 */
  luckyHours: string
}

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'] as const

/** FNV-1a：把任意字符串映射成 32 位无符号整数 */
function hashString(input: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

function pick<T>(list: readonly T[], seed: number): T {
  return list[seed % list.length]
}

/** 取两项且保证不重复 */
function pickTwo<T>(list: readonly T[], seed: number): [T, T] {
  const a = seed % list.length
  const b = (a + 1 + ((seed >>> 8) % (list.length - 1))) % list.length
  return [list[a], list[b]]
}

/** 关键词与签文成对，避免拼出莫名其妙的组合 */
const KEYWORDS: readonly { word: string; line: string }[] = [
  { word: '稳', line: '不急着赶路，火候到了自然成' },
  { word: '缓', line: '慢一点，慢本身就是手艺的一部分' },
  { word: '燃', line: '把搁置已久的那件事，今天点着火' },
  { word: '净', line: '清理台面，也清理心里那点杂音' },
  { word: '松', line: '弦别绷太紧，松弛感也是产品力' },
  { word: '蓄', line: '今天攒下的力气，下周会用得上' },
  { word: '收', line: '把散着的事收个尾，比开新头更值' },
  { word: '试', line: '允许一次失败的试做，答案在烤箱里' },
  { word: '留白', line: '留一点空，灵感才有地方落脚' },
  { word: '火候', line: '同样的配方，差别全在火候和耐心' },
  { word: '相见', line: '该让一个新东西，见见客人了' },
  { word: '回暖', line: '冷下来的关系，今天适合递一句问候' },
]

const GOOD: readonly string[] = [
  '上新', '试菜', '拍图', '复盘', '整理', '早睡', '约客',
  '补货', '写文案', '慢下来', '算账', '回访', '试新配方', '晒太阳',
]

const BAD: readonly string[] = [
  '熬夜', '硬撑', '接急单', '拖交付', '乱改配方',
  '空腹喝咖啡', '同时开三件事', '盲目比价', '反复改稿', '情绪化回消息',
]

const COLORS: readonly LuckyColor[] = [
  { name: '奶油白', hex: '#f5ede0' },
  { name: '莓果红', hex: '#c2495e' },
  { name: '抹茶绿', hex: '#8fae7b' },
  { name: '可可棕', hex: '#6b4a35' },
  { name: '雾霾蓝', hex: '#7a93a8' },
  { name: '杏桃橙', hex: '#e8a06a' },
  { name: '香芋紫', hex: '#a48bb5' },
  { name: '柠檬黄', hex: '#e6c96a' },
]

const HOURS: readonly string[] = [
  '07:00–09:00', '09:00–11:00', '11:00–13:00', '13:00–15:00',
  '15:00–17:00', '17:00–19:00', '19:00–21:00',
]

export function getFortune(clock: Date): FortuneData {
  const year = clock.getFullYear()
  const month = clock.getMonth() + 1
  const day = clock.getDate()
  const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`

  const base = hashString(dateKey)
  const kw = pick(KEYWORDS, base)

  return {
    dateKey,
    month: `${month}月`,
    day: String(day),
    weekday: WEEKDAYS[clock.getDay()],
    keyword: kw.word,
    line: kw.line,
    good: pickTwo(GOOD, base >>> 3),
    bad: pickTwo(BAD, base >>> 7),
    luckyColor: pick(COLORS, base >>> 11),
    luckyNumber: 1 + ((base >>> 13) % 9),
    score: 60 + ((base >>> 17) % 36),
    luckyHours: pick(HOURS, base >>> 19),
  }
}
