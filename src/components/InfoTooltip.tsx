import { Info } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

interface InfoTooltipProps {
  label: string
  text: string
  className?: string
}

type OpenMode = 'hover' | 'focus' | 'pinned'

export function InfoTooltip({ label, text, className }: InfoTooltipProps) {
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLSpanElement>(null)
  const closeTimer = useRef<number>(undefined)
  const [mode, setMode] = useState<OpenMode | null>(null)
  const open = mode !== null

  const cancelClose = () => window.clearTimeout(closeTimer.current)
  const scheduleClose = () => {
    cancelClose()
    closeTimer.current = window.setTimeout(() => setMode((current) => current === 'hover' ? null : current), 150)
  }

  useEffect(() => () => window.clearTimeout(closeTimer.current), [])

  useLayoutEffect(() => {
    const anchor = trigger.current
    const tooltip = panel.current
    if (!open || !anchor || !tooltip) return

    const viewport = window.visualViewport
    const position = () => {
      const margin = 12
      const gap = 6
      const leftEdge = (viewport?.offsetLeft ?? 0) + margin
      const topEdge = (viewport?.offsetTop ?? 0) + margin
      const rightEdge = leftEdge + (viewport?.width ?? document.documentElement.clientWidth) - margin * 2
      const bottomEdge = topEdge + (viewport?.height ?? window.innerHeight) - margin * 2
      tooltip.style.width = `${Math.min(280, rightEdge - leftEdge)}px`
      tooltip.style.maxHeight = `${Math.max(0, bottomEdge - topEdge)}px`

      const rect = anchor.getBoundingClientRect()
      const { offsetWidth: width, offsetHeight: height } = tooltip
      const above = rect.bottom + gap + height > bottomEdge && rect.top - topEdge > bottomEdge - rect.bottom
      const targetTop = above ? rect.top - gap - height : rect.bottom + gap
      const targetLeft = rect.left + (rect.width - width) / 2
      tooltip.dataset.side = above ? 'above' : 'below'
      tooltip.style.top = `${Math.max(topEdge, Math.min(targetTop, bottomEdge - height))}px`
      tooltip.style.left = `${Math.max(leftEdge, Math.min(targetLeft, rightEdge - width))}px`
    }

    position()
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position, true)
    viewport?.addEventListener('resize', position)
    viewport?.addEventListener('scroll', position)
    return () => {
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position, true)
      viewport?.removeEventListener('resize', position)
      viewport?.removeEventListener('scroll', position)
    }
  }, [open, text])

  useEffect(() => {
    if (!open) return
    const dismiss = (event: PointerEvent) => {
      const target = event.target as Node
      if (!trigger.current?.contains(target) && !panel.current?.contains(target)) setMode(null)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      setMode(null)
    }
    document.addEventListener('pointerdown', dismiss, true)
    document.addEventListener('keydown', escape, true)
    return () => {
      document.removeEventListener('pointerdown', dismiss, true)
      document.removeEventListener('keydown', escape, true)
    }
  }, [open])

  return (
    <>
      <button
        className={className ? `info-tooltip-trigger ${className}` : 'info-tooltip-trigger'}
        type="button"
        ref={trigger}
        aria-label={`Sobre ${label}`}
        aria-describedby={id}
        onPointerEnter={(event) => {
          if (event.pointerType !== 'mouse') return
          cancelClose()
          setMode((current) => current ?? 'hover')
        }}
        onPointerLeave={scheduleClose}
        onFocus={(event) => {
          if (event.currentTarget.matches(':focus-visible')) setMode('focus')
        }}
        onBlur={() => setMode((current) => current === 'hover' ? current : null)}
        onClick={() => setMode((current) => current === 'pinned' ? null : 'pinned')}
      >
        <Info size={15} aria-hidden="true" />
      </button>
      {createPortal(
        <span
          id={id}
          ref={panel}
          className="info-tooltip-panel"
          role="tooltip"
          hidden={!open}
          onPointerEnter={cancelClose}
          onPointerLeave={scheduleClose}
        >
          {text}
        </span>,
        document.body,
      )}
    </>
  )
}
