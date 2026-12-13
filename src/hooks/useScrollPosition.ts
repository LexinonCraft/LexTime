import { useCallback, useEffect, useState } from "react";

export function useLocalScrollPosition(): [number, React.Ref<HTMLElement>] {
  const [scrollPosition, setScrollPosition] = useState(0)

  const [finalizer, setFinalizer] = useState<(() => void) | null>(null)

  useEffect(() => {
    return () => {
      finalizer?.()
    }
  }, [finalizer])

  const ref = useCallback((node: HTMLElement | null) => {
    if (node) {
      const listener = () => setScrollPosition(node.scrollTop)
      node.addEventListener("scroll", listener)
      setFinalizer(() => () => node.removeEventListener("scroll", listener))
    } else {
      setFinalizer(null)
    }
  }, [])

  return [scrollPosition, ref]
}

export function useGlobalScrollPosition(): number {
  const [scrollPosition, setScrollPosition] = useState(0)

  useEffect(() => {
    const listener = () => setScrollPosition(window.scrollY)
    window.addEventListener("scroll", listener)
    return () => window.removeEventListener("scroll", listener)
  }, [])

  return scrollPosition
}
