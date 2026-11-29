import { ArrowRight } from 'lucide-react'
import logo from '../assets/logo.png'
import { Reveal } from './Reveal'

export function FinalCta() {
  return (
    <section className="final-cta" aria-labelledby="final-title">
      <img className="final-cta-watermark" src={logo} alt="" aria-hidden="true" />
      <Reveal className="container final-inner">
        <div>
          <p>Apresente sua startup ou explore rodadas abertas.</p>
          <h2 id="final-title">Pronto para dar o próximo passo?</h2>
        </div>
        <div className="final-actions">
          <a className="button button-white" href="/cadastro/startup">Sou startup<ArrowRight size={18} aria-hidden="true" /></a>
          <a className="button button-white-outline" href="/cadastro/investidor">Sou investidor<ArrowRight size={18} aria-hidden="true" /></a>
        </div>
      </Reveal>
    </section>
  )
}
