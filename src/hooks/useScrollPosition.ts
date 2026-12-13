import { useCallback, useEffect, useState } from "react";

export default function useScrollPosition(): [number, React.Ref<HTMLElement>] {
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
