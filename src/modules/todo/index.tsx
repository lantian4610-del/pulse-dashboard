import type { DashboardModule, ModuleProps } from '../types'
import TodoList from './TodoList'
import { useTodos } from './useTodos'

/**
 * 待办模块 —— 3 格宽 × 4 格高。
 * 数据存本地 JSON（随程序拷走），增删改由模块内的 useTodos 自管。
 */
function TodoModule({ size }: ModuleProps) {
  const todos = useTodos()
  return (
    <TodoList
      todos={todos.todos}
      onAdd={todos.add}
      onToggle={todos.toggle}
      onRemove={todos.remove}
      onClearDone={todos.clearDone}
      size={size}
    />
  )
}

const module: DashboardModule = {
  meta: {
    id: 'todo',
    label: '待办清单',
    description: '本地持久化的待办，支持增删勾选、逾期提醒',
    col: 3,
    row: 4,
    x: 0,
    y: 4,
    order: 40,
    defaultEnabled: true,
  },
  Component: TodoModule,
}

export default module
