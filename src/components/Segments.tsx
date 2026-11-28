import { segmentos } from '../data/landing'
import { Reveal } from './Reveal'
import { LandingSegmentIcon } from './LandingSegmentIcon'

export function Segments() {
  return (
    <section id="segmentos" className="section" aria-labelledby="segments-title">
      <div className="container segments-layout">
        <Reveal className="section-heading section-heading-left">
          <p className="kicker">Afinidade importa</p>
          <h2 id="segments-title">Explore rodadas por segmento.</h2>
          <p>Filtre rodadas abertas por setor e use a pontuação de match para comparar a afinidade com a sua tese.</p>
          <small>Lista ilustrativa.</small>
        </Reveal>
        <Reveal className="segment-cloud" delay={80}>
          {segmentos.map((segmento, index) => (
            <button type="button" className={index === 0 || index === 5 ? 'is-highlighted' : ''} key={segmento.id}>
              <LandingSegmentIcon name={segmento.nome} />
              {segmento.nome}
            </button>
          ))}
        </Reveal>
      </div>
    </section>
  )
}
