import { ArrowUpRight } from 'lucide-react'
import traction from '../assets/quick-actions/traction.svg?no-inline'
import funding from '../assets/quick-actions/funding.svg?no-inline'
import intelligence from '../assets/quick-actions/intelligence.svg?no-inline'
import proposals from '../assets/rounds-management/proposals.svg?no-inline'
import profile from '../assets/quick-actions/profile.svg?no-inline'
import radar from '../assets/intelligence/radar.svg?no-inline'
import conversations from '../assets/quick-actions/conversations.svg?no-inline'
import { audiences } from '../data/landing'
import { Reveal } from './Reveal'

const artwork = {
  startup: [traction, funding, proposals, intelligence],
  investidor: [profile, radar, traction, conversations],
} as const

export function AudiencePaths() {
  return (
    <section id="comecar" className="section section-soft" aria-labelledby="paths-title">
      <div className="container">
        <Reveal className="section-heading section-heading-left">
          <p className="kicker">Dois caminhos, o mesmo ponto de encontro</p>
          <h2 id="paths-title">Escolha como você quer começar.</h2>
        </Reveal>
        <div className="audience-grid">
          {audiences.map((audience, index) => (
            <Reveal className={`audience-card audience-${audience.type}`} delay={index * 80} key={audience.type}>
              <article id={`para-${audience.type === 'startup' ? 'startups' : 'investidores'}`}>
                <div className="audience-accent" aria-hidden="true" />
                <p className="audience-eyebrow">{audience.eyebrow}</p>
                <h3>{audience.title}</h3>
                <ul>
                  {audience.items.map((item, itemIndex) => (
                    <li key={item}>
                      <img className="audience-art" src={artwork[audience.type][itemIndex]} width="34" height="34" alt="" decoding="async" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <a className={`button button-${audience.type === 'startup' ? 'navy' : 'teal'}`} href={audience.href}>
                  {audience.cta}<ArrowUpRight size={18} aria-hidden="true" />
                </a>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
