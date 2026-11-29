import { useEffect, useRef, useState } from 'react'

export function OverviewMetricValue({ value, format = String }: {
  value: number
  format?: (value: number) => string
}) {
  const [displayed, setDisplayed] = useState(0)
  const currentValue = useRef(0)

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0

    const showFinalValue = () => {
      currentValue.current = value
      setDisplayed(value)
    }

    const onMotionChange = () => {
      if (!motion.matches) return
      cancelAnimationFrame(frame)
      showFinalValue()
    }

    if (motion.matches) showFinalValue()
    else if (currentValue.current !== value) {
      const from = currentValue.current
      const start = performance.now()
      const update = (now: number) => {
        const progress = Math.min(1, (now - start) / 480)
        const eased = 1 - (1 - progress) ** 3
        const next = progress === 1 ? value : Math.round(from + (value - from) * eased)
        currentValue.current = next
        setDisplayed(next)
        if (progress < 1) frame = requestAnimationFrame(update)
      }
      frame = requestAnimationFrame(update)
    }

    motion.addEventListener('change', onMotionChange)
    return () => {
      cancelAnimationFrame(frame)
      motion.removeEventListener('change', onMotionChange)
    }
  }, [value])

  const formatted = format(value)
  return (
    <p className="stat-value">
      <span className="sr-only">{formatted}</span>
      <span className="overview-value-animated" aria-hidden="true">{format(displayed)}</span>
      <span className="overview-value-static" aria-hidden="true">{formatted}</span>
    </p>
  )
}
