import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { HOME_CATEGORIES, type CategoryItem } from '../data'

export function CategoryNavbar({
  activeId,
  onSelect,
}: {
  activeId: string
  onSelect: (category: CategoryItem) => void
}) {
  const trackRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const hasMountedRef = useRef(false)
  const [indicator, setIndicator] = useState({ left: 0, width: 0, ready: false, animate: false })

  const measureActive = useCallback(
    (animate: boolean) => {
      const activeEl = itemRefs.current[activeId]
      if (!activeEl) return
      const nextLeft = activeEl.offsetLeft
      const nextWidth = activeEl.offsetWidth
      setIndicator((prev) => {
        if (prev.ready && prev.left === nextLeft && prev.width === nextWidth && prev.animate === animate) {
          return prev
        }
        return { left: nextLeft, width: nextWidth, ready: true, animate }
      })
    },
    [activeId],
  )

  useLayoutEffect(() => {
    const shouldAnimate = hasMountedRef.current
    measureActive(shouldAnimate)

    if (!hasMountedRef.current) {
      hasMountedRef.current = true
      const raf = window.requestAnimationFrame(() => {
        setIndicator((prev) => (prev.ready && !prev.animate ? { ...prev, animate: true } : prev))
      })
      return () => window.cancelAnimationFrame(raf)
    }

    const activeEl = itemRefs.current[activeId]
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' })
    }
  }, [activeId, measureActive])

  useEffect(() => {
    const track = trackRef.current
    const onResize = () => measureActive(false)
    window.addEventListener('resize', onResize)

    let observer: ResizeObserver | undefined
    if (track && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => measureActive(false))
      observer.observe(track)
    }

    let cancelled = false
    document.fonts?.ready.then(() => {
      if (!cancelled) measureActive(false)
    })

    return () => {
      cancelled = true
      window.removeEventListener('resize', onResize)
      observer?.disconnect()
    }
  }, [measureActive])

  return (
    <section className="home-category-section" aria-label="PG categories">
      <div className="home-categories">
        <div className="home-categories-track" ref={trackRef} role="tablist" aria-label="Filter stays by category">
          {HOME_CATEGORIES.map((category) => {
            const isSelected = category.id === activeId
            return (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                ref={(node) => {
                  itemRefs.current[category.id] = node
                }}
                className={`home-category ${isSelected ? 'selected' : ''}`}
                onClick={() => {
                  if (!isSelected) onSelect(category)
                }}
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  {category.icon}
                </span>
                <small>{category.name}</small>
              </button>
            )
          })}
          <span
            aria-hidden="true"
            className={`home-category-indicator ${indicator.animate ? '' : 'no-animate'}`}
            style={{
              width: `${indicator.width}px`,
              transform: `translate3d(${indicator.left}px, 0, 0)`,
              opacity: indicator.ready ? 1 : 0,
            }}
          />
        </div>
      </div>
    </section>
  )
}
