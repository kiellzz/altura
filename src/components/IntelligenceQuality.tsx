import { ArrowRight, CheckCircle2, MinusCircle, X } from 'lucide-react'
import { useId, useRef } from 'react'
import type { DataQualityIndicator } from '../lib/intelligenceApi'
import { IntelligenceArt } from './IntelligenceArt'

const groups = [
  { title: 'Perfil e mercado', pattern: /identificação da startup|segmento de mercado|diferencial competitivo/i },
  { title: 'Finanças e eficiência', pattern: /receita mensal|\bmrr\b|despesa operacional|saldo de caixa|margem bruta|\bcac\b/i },
  { title: 'Tração e retenção', pattern: /tração|crescimento mensal|clientes ativos|pilotos|\bchurn\b/i },
  { title: 'Atualidade dos dados', pattern: /mês de referência/i },
]

const fallbackGroup = 'Outros critérios'
const caution = 'O nível descreve a base analisada. Ele não garante a precisão do diagnóstico nem constitui uma recomendação de investimento.'

export function IntelligenceQuality({ quality }: { quality: DataQualityIndicator }) {
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const verified = quality.criteriosAtendidos.length
  const missing = quality.dadosFaltantesOuRecomendados.length
  const total = verified + missing
  const percent = total ? Math.round(verified / total * 100) : null
  const grouped = new Map<string, string[]>()
  for (const item of quality.criteriosAtendidos) {
    const title = groups.find(({ pattern }) => pattern.test(item))?.title ?? fallbackGroup
    const items = grouped.get(title)
    if (items) items.push(item)
    else grouped.set(title, [item])
  }

  const open = () => {
    dialog.current?.showModal()
    closeButton.current?.focus()
  }

  return (
    <section className="intel-panel intel-quality" data-status={quality.status}>
      <div className="intel-heading"><IntelligenceArt name="quality" /><h2>Confiabilidade dos dados</h2></div>
      <QualitySummary label={quality.nivelRotulo} percent={percent} verified={verified} missing={missing} />
      <p className="intel-quality-note">{caution}</p>
      <button ref={trigger} className="button intel-quiet intel-quality-trigger" type="button" aria-haspopup="dialog" aria-controls={id} onClick={open}>
        Ver critérios <ArrowRight size={16} aria-hidden="true" />
      </button>

      <dialog
        className="intel-quality-drawer"
        id={id}
        ref={dialog}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-summary`}
        onClose={() => trigger.current?.focus({ preventScroll: true })}
        onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close() }}
      >
        <div className="intel-drawer-layout">
          <header className="intel-drawer-header">
            <div className="intel-heading">
              <IntelligenceArt name="quality" size={36} />
              <h2 id={`${id}-title`}>Critérios de confiabilidade</h2>
            </div>
            <button ref={closeButton} className="button intel-quiet intel-drawer-close" type="button" aria-label="Fechar critérios" onClick={() => dialog.current?.close()}><X size={18} aria-hidden="true" /></button>
          </header>
          <div className="intel-drawer-body">
            <QualitySummary label={quality.nivelRotulo} percent={percent} verified={verified} missing={missing} />
            <p id={`${id}-summary`} className="intel-drawer-note">{caution}</p>
            {quality.orientacaoMelhoria && <p className="intel-drawer-guidance">{quality.orientacaoMelhoria}</p>}
            {missing > 0 && <Criteria title="Ausentes ou a revisar" items={quality.dadosFaltantesOuRecomendados} />}

            {verified > 0 && (
              <section className="intel-criteria-verified">
                <h3>Critérios atendidos</h3>
                {[...groups.map(({ title }) => title), fallbackGroup].map((title) => {
                  const items = grouped.get(title)
                  return items && <Criteria key={title} title={title} items={items} verified />
                })}
              </section>
            )}
          </div>
        </div>
      </dialog>
    </section>
  )
}

function QualitySummary({ label, percent, verified, missing }: { label: string; percent: number | null; verified: number; missing: number }) {
  return (
    <div className="intel-quality-level">
      {percent !== null && (
        <div className="intel-quality-ring" role="img" aria-label={`${percent}% dos critérios atendidos`}>
          <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
            <circle className="intel-quality-track" cx="32" cy="32" r="28" />
            <circle className="intel-quality-fill" cx="32" cy="32" r="28" pathLength="100" strokeDasharray={`${percent} 100`} />
          </svg>
          <strong aria-hidden="true">{percent}%</strong>
        </div>
      )}
      <div>
        <strong>{label}</strong>
        <p>{percent === null ? 'Critérios indisponíveis' : `${verified} de ${verified + missing} critérios atendidos`}</p>
        {percent !== null && <p className="intel-quality-missing">{missing} ausentes ou a revisar</p>}
      </div>
    </div>
  )
}

function Criteria({ title, items, verified = false }: { title: string; items: string[]; verified?: boolean }) {
  const Icon = verified ? CheckCircle2 : MinusCircle
  const Tag = verified ? 'h4' : 'h3'
  return (
    <section className="intel-criteria" data-tone={verified ? 'positive' : 'warning'}>
      <Tag>{title}<span>{items.length}</span></Tag>
      <ul>{items.map((item, index) => <li key={index}><Icon size={16} aria-hidden="true" />{item}</li>)}</ul>
    </section>
  )
}
