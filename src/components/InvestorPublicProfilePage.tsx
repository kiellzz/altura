import { ArrowLeft, BriefcaseBusiness, LoaderCircle, MapPin, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import genericInvestorImage from '../assets/generic_Investor.png'
import identityArt from '../assets/quick-actions/profile.svg?no-inline'
import segmentsArt from '../assets/intelligence/compass.svg?no-inline'
import { traduzirErroApi } from '../lib/apiErrors'
import { carregarDetalhesInvestidor, type InvestorDetailsData } from '../lib/perfilApi'
import { Brand } from './Brand'
import { DashboardNavMenu } from './DashboardNavMenu'
import { DashboardArtwork } from './DashboardArtwork'
import { InvestorLinkedInLink } from './InvestorProfileDetails'
import { PublicProfileIdentity, PublicProfileSectionTitle } from './PublicProfilePresentation'
import { SegmentIcon } from './SegmentIcon'
import { ThemeToggle } from './ThemeToggle'

export function InvestorPublicProfilePage({ investorUserId, onBack }: { investorUserId: string; onBack: () => void }) {
  const [investor, setInvestor] = useState<InvestorDetailsData | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    void carregarDetalhesInvestidor(investorUserId).then((profile) => {
      if (active) setInvestor(profile)
    }).catch((cause) => {
      if (active) setError(traduzirErroApi(cause))
    })
    return () => { active = false }
  }, [investorUserId])

  const location = [investor?.cidade, investor?.estado].filter(Boolean).join(', ')

  return (
    <main id="conteudo" className="dashboard-shell public-profile-page">
      <header className="dashboard-header">
        <div className="dashboard-header-content">
          <div className="dashboard-brand"><DashboardNavMenu /><Brand /><div className="dashboard-user-info"><p className="kicker">Rede Altura</p><h1>Perfil do investidor</h1></div></div>
          <div className="dashboard-actions">
            <ThemeToggle />
            <button className="button button-ghost button-compact" type="button" onClick={onBack}><ArrowLeft size={17} aria-hidden="true" />Voltar ao feed</button>
          </div>
        </div>
      </header>
      <div className="dashboard-content startup-public-content">
        {investor ? <>
          <section className="startup-public-hero" aria-labelledby="investor-public-title">
            <PublicProfileIdentity
              name={investor.nome}
              image={investor.imagemPerfil}
              fallback={genericInvestorImage}
              headingId="investor-public-title"
              metadata={<>
                <span><BriefcaseBusiness size={16} aria-hidden="true" />{investor.tipo}</span>
                {location && <span><MapPin size={16} aria-hidden="true" />{location}</span>}
              </>}
              actions={investor.linkedinUrl && <div className="startup-public-links"><InvestorLinkedInLink url={investor.linkedinUrl} className="button-outline button-compact" /></div>}
            />
            <div className="startup-public-about">
              <h3><DashboardArtwork src={identityArt} size={28} className="public-profile-art" />Sobre o investidor</h3>
              <p>{investor.biografia || 'O investidor ainda não adicionou uma biografia.'}</p>
            </div>
          </section>
          <section className="startup-public-info-card public-profile-interests">
            <PublicProfileSectionTitle artwork={segmentsArt}>Segmentos de interesse</PublicProfileSectionTitle>
            {investor.segmentos.length > 0
              ? <div className="startup-public-segments"><div>{investor.segmentos.map((segment) => <span key={segment}><SegmentIcon nome={segment} />{segment}</span>)}</div></div>
              : <p className="startup-public-muted">Nenhum segmento informado.</p>}
          </section>
        </> : (
          <section className="startup-public-status" role={error ? 'alert' : 'status'}>
            {error ? <><UserRound size={30} aria-hidden="true" /><h2>Perfil indisponível</h2><p>{error}</p></>
              : <><LoaderCircle className="feed-spin" size={30} aria-hidden="true" /><h2>Carregando perfil do investidor…</h2></>}
          </section>
        )}
      </div>
    </main>
  )
}
