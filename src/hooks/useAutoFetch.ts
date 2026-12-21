import { useEffect, useRef, useState } from 'react'

interface Options<T> {
  intervalMs: number
  enabled?: boolean
  initial?: T
  /** 失败重试间隔，默认 intervalMs */
  retryMs?: number
}

interface Result<T> {
  data: T | null
  loading: boolean
  error: string | null
  updatedAt: number | null
  refresh: () => void
}

/**
 * 自动刷新数据 hook：
 * - 挂载即拉一次，之后按 intervalMs 定时刷新（真正的自动刷新，无需手动）
 * - 失败后按 retryMs 退避重试，期间保留上一次成功的数据（不清空）
 */
export function useAutoFetch<T>(
  fetcher: () => Promise<T>,
  deps: unknown[],
  options: Options<T>
): Result<T> {
  const { intervalMs, enabled = true, retryMs } = options
  const [data, setData] = useState<T | null>(options.initial ?? null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [updatedAt, setUpdatedAt] = useState<number | null>(null)
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher
  const timerRef = useRef<number | null>(null)
  const mountedRef = useRef(true)

  const run = () => {
    if (!enabled) return
    fetcherRef
      .current()
      .then((d) => {
        if (!mountedRef.current) return
        setData(d)
        setError(null)
        setUpdatedAt(Date.now())
      })
      .catch((e) => {
        if (!mountedRef.current) return
        setError(e instanceof Error ? e.message : '加载失败')
      })
      .finally(() => {
        if (mountedRef.current) setLoading(false)
      })
  }

  useEffect(() => {
    mountedRef.current = true
    run()
    return () => {
      mountedRef.current = false
      if (timerRef.current) window.clearInterval(timerRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => {
    if (!enabled) return
    if (timerRef.current) window.clearInterval(timerRef.current)
    timerRef.current = window.setInterval(run, retryMs || intervalMs)
    return () => { if (timerRef.current) window.clearInterval(timerRef.current) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, intervalMs, retryMs, ...deps])

  return { data, loading, error, updatedAt, refresh: run }
}
