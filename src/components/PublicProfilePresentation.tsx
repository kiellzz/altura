import { ZoomableImage } from './ZoomableImage'
import { DashboardArtwork } from './DashboardArtwork'
import type { ReactNode } from 'react'
import './NetworkTheme.css'
import './PublicProfilePage.css'

export function PublicProfileIdentity({ name, image, fallback, metadata, actions, headingId }: {
  name: string
  image: string | null
  fallback: string
  metadata: ReactNode
  actions?: ReactNode
  headingId: string
}) {
  return (
    <>
      <div className="startup-public-cover" aria-hidden="true" />
      <div className="startup-public-identity">
        <div className="startup-public-logo">
          <ZoomableImage
            src={image || fallback}
            alt={image ? `Imagem de perfil de ${name}` : `Imagem padrão de ${name}`}
            className={image ? undefined : 'public-profile-logo-fallback'}
          />
        </div>
        <div className="startup-public-title">
          <h2 id={headingId}>{name}</h2>
          <div className="public-profile-meta">{metadata}</div>
        </div>
        {actions && <div className="startup-public-actions">{actions}</div>}
      </div>
    </>
  )
}

export function PublicProfileSectionTitle({ artwork, children }: { artwork: string; children: ReactNode }) {
  return <h2 className="public-profile-section-title"><DashboardArtwork src={artwork} size={38} className="public-profile-art" />{children}</h2>
}
