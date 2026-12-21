import { useCallback, useEffect, useRef, useState } from 'react'
import type { Todo } from '../../types'

export function useTodos() {
  const [todos, setTodos] = useState<Todo[]>([])
  const [loaded, setLoaded] = useState(false)
  const todosRef = useRef<Todo[]>([])

  useEffect(() => {
    window.desktop?.getTodos?.()
      .then((list) => { todosRef.current = list || []; setTodos(list || []); setLoaded(true) })
      .catch(() => setLoaded(true))
  }, [])

  const persist = useCallback((next: Todo[]) => {
    todosRef.current = next
    setTodos(next)
    window.desktop?.saveTodos?.(next).catch(() => {})
  }, [])

  const add = useCallback((text: string, due?: string) => {
    const t: Todo = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      text: text.trim(),
      done: false,
      createdAt: Date.now(),
      due,
    }
    if (t.text) persist([...todosRef.current, t])
  }, [persist])

  const toggle = useCallback((id: string) => {
    persist(todosRef.current.map((t) => (t.id === id ? { ...t, done: !t.done } : t)))
  }, [persist])

  const remove = useCallback((id: string) => {
    persist(todosRef.current.filter((t) => t.id !== id))
  }, [persist])

  const clearDone = useCallback(() => {
    persist(todosRef.current.filter((t) => !t.done))
  }, [persist])

  return { todos, loaded, add, toggle, remove, clearDone }
}
