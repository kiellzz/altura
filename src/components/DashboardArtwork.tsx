import type { ReactNode } from 'react'

export function DashboardArtwork({ src, size, className, children }: {
  src: string
  size: number
  className: string
  children?: ReactNode
}) {
  return (
    <span className={className} aria-hidden="true">
      <img src={src} alt="" width={size} height={size} decoding="async" />
      {children}
    </span>
  )
}
