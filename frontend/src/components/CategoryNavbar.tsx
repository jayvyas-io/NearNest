import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

export type CategoryItem = {
  id: string
  name: string
  icon: string
  room?: string
  gender?: string
  exploreUrl: string
}

export const HOME_CATEGORIES: CategoryItem[] = [
  { id: 'all', name: 'All PGs', icon: 'apps', exploreUrl: '/explore' },
  { id: 'single', name: 'Single Sharing', icon: 'single_bed', room: 'Single Sharing', exploreUrl: '/explore?room=Single%20Sharing' },
  { id: 'double', name: 'Double Sharing', icon: 'king_bed', room: 'Double Sharing', exploreUrl: '/explore?room=Double%20Sharing' },
  { id: 'triple', name: 'Triple Sharing', icon: 'groups', room: 'Triple Sharing', exploreUrl: '/explore?room=Triple%20Sharing' },
  { id: 'girls', name: 'Girls PG', icon: 'female', gender: 'Girls PG', exploreUrl: '/explore?gender=Girls%20PG' },
  { id: 'boys', name: 'Boys PG', icon: 'male', gender: 'Boys PG', exploreUrl: '/explore?gender=Boys%20PG' },
  { id: 'coliving', name: 'Co-living', icon: 'apartment', gender: 'Unisex PG', exploreUrl: '/explore?gender=Unisex%20PG' },
]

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
