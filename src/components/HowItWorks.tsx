import identity from '../assets/quick-actions/profile.svg?no-inline'
import match from '../assets/intelligence/radar.svg?no-inline'
import proposals from '../assets/rounds-management/proposals.svg?no-inline'
import { steps } from '../data/landing'
import { Reveal } from './Reveal'

const artwork = [identity, match, proposals] as const

export function HowItWorks() {
  return (
    <section id="como-funciona" className="section" aria-labelledby="como-title">
      <div className="container">
        <Reveal className="section-heading">
          <p className="kicker">Uma jornada simples</p>
          <h2 id="como-title">Do perfil à negociação.</h2>
          <p>Conheça as etapas para apresentar sua startup, explorar rodadas e conversar sobre propostas.</p>
        </Reveal>
        <div className="steps-grid">
          <div className="steps-line" aria-hidden="true" />
          {steps.map((step, index) => (
            <Reveal className="step-card" delay={index * 70} key={step.number}>
              <div className="step-card-top">
                <img className="step-art" src={artwork[index]} width="76" height="76" alt="" decoding="async" />
                <span className="step-number">{step.number}</span>
              </div>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
