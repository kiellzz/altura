import { Linkedin } from 'lucide-react'
import genericInvestorImage from '../assets/generic_Investor.png'
import type { InvestorDetailsData } from '../lib/perfilApi'
import { SegmentIcon } from './SegmentIcon'
import { ZoomableImage } from './ZoomableImage'

export function InvestorProfileDetails({ investor, titleId }: { investor: InvestorDetailsData; titleId: string }) {
  const location = [investor.cidade, investor.estado].filter(Boolean).join(', ')

  return (
    <>
      <div className="startup-profile-preview-header investor-details-preview-header">
        <div className="startup-profile-preview-logo investor-details-preview-avatar">
          <ZoomableImage src={investor.imagemPerfil || genericInvestorImage} alt={investor.imagemPerfil ? `Foto de ${investor.nome}` : `Imagem padrão de ${investor.nome}`} />
        </div>
        <div><p className="kicker">Perfil do investidor</p><h2 id={titleId}>{investor.nome}</h2><p>{investor.tipo}{location && ` · ${location}`}</p></div>
      </div>
      <section className="details-modal-section details-modal-section--about">
        <h3>Sobre</h3><p className="details-modal-about-text">{investor.biografia || 'O investidor ainda não adicionou uma biografia.'}</p>
      </section>
      <section className="details-modal-section">
        <h3>Segmentos de interesse</h3>
        {investor.segmentos.length > 0
          ? <div className="details-modal-tags">{investor.segmentos.map((segment) => <span key={segment}><SegmentIcon nome={segment} />{segment}</span>)}</div>
          : <p className="investor-details-muted">Nenhum segmento informado.</p>}
      </section>
    </>
  )
}

export function InvestorLinkedInLink({ url, className = 'button-linkedin' }: { url: string | null; className?: string }) {
  return url && <a className={`button ${className}`} href={url} target="_blank" rel="noreferrer"><Linkedin size={17} aria-hidden="true" />Ver LinkedIn</a>
}
