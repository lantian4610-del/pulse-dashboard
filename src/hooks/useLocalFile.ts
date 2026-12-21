import { useEffect, useRef, useState } from 'react'

/**
 * 轮询本地文件读取器：每 intervalMs 调用一次 reader，按签名(signature)判断是否变化。
 * 用于检测外部 Agent 写入的 news.md 是否更新。
 */
export function useLocalFile<T>(
  reader: () => Promise<T>,
  signature: (data: T) => string,
  intervalMs = 60_000
) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [updatedAt, setUpdatedAt] = useState<number | null>(null)
  const sigRef = useRef<string>('')
  const readerRef = useRef(reader)
  readerRef.current = reader

  const check = () => {
    readerRef
      .current()
      .then((d) => {
        const sig = signature(d)
        if (sig !== sigRef.current) {
          sigRef.current = sig
          setData(d)
          setUpdatedAt(Date.now())
        }
        setError(null)
      })
      .catch((e) => setError(e instanceof Error ? e.message : '读取失败'))
  }

  useEffect(() => {
    check()
    const t = window.setInterval(check, intervalMs)
    return () => window.clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intervalMs])

  return { data, error, updatedAt }
}
