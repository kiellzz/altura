import { useId } from 'react'
import finance from '../assets/intelligence/finance.svg?no-inline'
import product from '../assets/intelligence/product.svg?no-inline'

const artwork: Record<string, string> = {
  Finanças: finance,
  'Software e serviços digitais': product,
}

const silhouettes: Record<string, string> = {
  Saúde: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  Educação: 'M2 9l10-5 10 5-10 5zM6 12v5l6 3 6-3v-5l-6 3z',
  Agricultura: 'M11 21v-8C5 13 3 9 3 5c5 0 8 2 9 6 1-5 4-8 9-8 0 6-3 10-8 10v8z',
  Logística: 'M2 6h13v4h4l3 4v4h-3a3 3 0 01-6 0H9a3 3 0 01-6 0H2z',
  'Energia e sustentabilidade': 'M19 3c1 8-1 14-8 15-2 0-3-1-3-2l7-8-9 6c-1-6 4-9 13-11zM5 21l3-6 2 2-3 4z',
  Alimentação: 'M4 5v5h2V5h2v5h2V5h2v5c0 2-1 4-3 4v6H7v-6c-2 0-3-2-3-4zM19 4v16h-2v-6h-3c0-5 2-8 5-10z',
  Varejo: 'M4 9h16l1 11H3zM8 9V7a4 4 0 018 0v2h-2V7a2 2 0 00-4 0v2z',
  'Governo e impacto social': 'M2 9l10-5 10 5v2H2zM5 12h3v5H5zm5 0h4v5h-4zm6 0h3v5h-3zM3 18h18v2H3z',
}

export function LandingSegmentIcon({ name }: { name: string }) {
  const gradient = useId()
  const src = artwork[name]
  if (src) return <img className="landing-segment-art" src={src} width="23" height="23" alt="" decoding="async" />

  const silhouette = silhouettes[name]
  return (
    <svg className="landing-segment-art" width="23" height="23" viewBox="0 0 26 26" aria-hidden="true">
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#e2d5ff" />
          <stop offset=".48" stopColor="#a799f1" />
          <stop offset="1" stopColor="#6453c4" />
        </linearGradient>
      </defs>
      <path d={silhouette} transform="translate(2 2)" fill="#443589" />
      <path d={silhouette} fill={`url(#${gradient})`} stroke="#8574d5" strokeWidth=".65" strokeLinejoin="round" />
    </svg>
  )
}
