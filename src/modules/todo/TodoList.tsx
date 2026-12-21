import { useState } from 'react'
import type { FormEvent } from 'react'
import type { ModuleSize, Todo } from '../../types'
import { moduleBox } from '../layout'

interface Props {
  todos: Todo[]
  onAdd: (text: string, due?: string) => void
  onToggle: (id: string) => void
  onRemove: (id: string) => void
  onClearDone: () => void
  size: ModuleSize
}

function isOverdue(due?: string) {
  if (!due) return false
  const today = new Date().toISOString().slice(0, 10)
  return due < today
}

/** 待办清单：按占格自适应 —— 小卡只留列表，中大卡才给表单与完成进度 */
export default function TodoList({ todos, onAdd, onToggle, onRemove, onClearDone, size }: Props) {
  const [text, setText] = useState('')
  const [due, setDue] = useState('')
  const { col, area, shape } = moduleBox(size)

  const remaining = todos.filter((t) => !t.done)
  const done = todos.filter((t) => t.done)
  const overdueCount = remaining.filter((t) => isOverdue(t.due)).length
  const progress = todos.length ? (done.length / todos.length) * 100 : 0

  // 表单至少要 2 格宽才放得下（输入框 + 日期 + 按钮）；进度条需要纵向余量
  const showForm = area >= 6 && col >= 2 && shape !== 'wide'
  const showFooter = area >= 10
  const dense = area < 8
  const rowH = dense ? 'min-h-[34px] py-1.5' : 'min-h-[42px] py-2.5'

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return
    onAdd(text, due || undefined)
    setText('')
    setDue('')
  }

  return (
    <section className="glass pad-mod flex flex-col h-full min-h-0 overflow-hidden">
      {/* 标题 */}
      <div className={`flex items-center justify-between gap-2 shrink-0 ${dense ? 'mb-2' : 'mb-3'}`}>
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-1 h-3.5 rounded-full bg-accent/70 shrink-0" />
          <h3 className="card-label truncate">待办清单</h3>
          <span className="glass-chip rounded-full px-2 py-0.5 fs-meta text-accent/85 tnum border-accent/20 shrink-0 whitespace-nowrap">{remaining.length} 项</span>
          {overdueCount > 0 && <span className="rounded-full px-2 py-0.5 fs-meta text-up tnum bg-up/10 border border-up/25 shrink-0 whitespace-nowrap">{overdueCount} 逾期</span>}
        </div>
        {done.length > 0 && !dense && (
          <button onClick={onClearDone} className="fs-meta text-white/30 hover:text-white/70 whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent">清除已完成</button>
        )}
      </div>

      {/* 添加表单 */}
      {showForm && (
        <form onSubmit={submit} className="flex gap-2 mb-3 shrink-0">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="添加待办…"
            aria-label="待办内容"
            className="flex-1 min-w-0 min-h-[36px] bg-white/[0.045] border border-white/[0.09] rounded-xl px-3 py-1.5 fs-body text-white placeholder-white/30 focus:border-accent/40 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          />
          {col >= 3 && (
            <input
              type="date"
              value={due}
              onChange={(e) => setDue(e.target.value)}
              aria-label="截止日期"
              className="w-[122px] min-h-[36px] bg-white/[0.045] border border-white/[0.09] rounded-xl px-2 py-1.5 fs-meta text-white/60 focus:border-accent/40 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent [color-scheme:dark]"
            />
          )}
          <button type="submit" aria-label="添加" className="w-[44px] min-h-[36px] rounded-xl bg-accent/15 hover:bg-accent/25 text-accent border border-accent/30 fs-body leading-none transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent">+</button>
        </form>
      )}

      {/* 列表 */}
      <ul className={`flex-1 overflow-y-auto pr-1 space-y-1.5 min-h-0 mask-fade-b ${dense ? 'list-center' : ''}`}>
        {remaining.map((t) => {
          const overdue = isOverdue(t.due)
          return (
            <li key={t.id} className={`group flex items-center gap-2.5 rounded-xl bg-white/[0.03] border border-white/[0.055] px-3 ${rowH} hover:border-white/[0.11] transition-colors`}>
              <button onClick={() => onToggle(t.id)} aria-label={`完成：${t.text}`} className="w-[16px] h-[16px] rounded-[5px] border border-white/30 hover:border-accent hover:bg-accent/10 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent" />
              <span className="flex-1 fs-body text-white/85 min-w-0 truncate">{t.text}</span>
              {t.due && <span className={`fs-meta tnum shrink-0 ${overdue ? 'text-up' : 'text-white/35'}`}>{overdue ? '逾期 ' : ''}{t.due.slice(5)}</span>}
              <button onClick={() => onRemove(t.id)} aria-label={`删除：${t.text}`} className="text-white/20 hover:text-up opacity-0 group-hover:opacity-100 transition-opacity shrink-0 focus:outline-none focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-accent">×</button>
            </li>
          )
        })}
        {done.map((t) => (
          <li key={t.id} className={`flex items-center gap-2.5 rounded-xl px-3 ${rowH} opacity-45`}>
            <button onClick={() => onToggle(t.id)} aria-label={`取消完成：${t.text}`} className="w-[16px] h-[16px] rounded-[5px] bg-accent/55 grid place-items-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent">
              <svg className="w-2.5 h-2.5 text-ink-950" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M5 12l5 5L20 7"/></svg>
            </button>
            <span className="flex-1 fs-body text-white/60 line-through min-w-0 truncate">{t.text}</span>
            <button onClick={() => onRemove(t.id)} aria-label={`删除：${t.text}`} className="text-white/20 hover:text-up shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent">×</button>
          </li>
        ))}
        {!todos.length && <li className="text-center text-white/25 fs-body py-8">暂无待办，添加一个吧</li>}
      </ul>

      {/* 底部锚点：完成进度 */}
      {showFooter && (
        <div className="shrink-0 pt-2.5 mt-2.5 border-t border-white/[0.07]">
          <div className="flex items-center justify-between font-mono fs-meta tracking-[0.12em] text-white/30 mb-1.5">
            <span>完成进度</span>
            <span className="tnum text-accent/65">{done.length} / {todos.length}</span>
          </div>
          <div className="h-[3px] rounded-full bg-white/[0.07] overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-r from-accent/40 to-accent transition-[width] duration-500 ease-out" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}
    </section>
  )
}
