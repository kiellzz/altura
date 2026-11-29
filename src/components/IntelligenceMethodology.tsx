import { AlertTriangle, ArrowUpRight, ChevronDown } from 'lucide-react'
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import transparency from '../assets/intelligence/transparency.svg?no-inline'
import { formatBRL, formatNumber, formatPercent } from '../lib/formatters'
import type { IntelligenceReportData } from '../lib/intelligenceApi'
import { allBenchmarks } from '../metrics/benchmarks'
import { DashboardArtwork } from './DashboardArtwork'
import { IntelligenceArt } from './IntelligenceArt'

const tabs = ['Fórmulas e premissas', 'Fontes e referências', 'Limitações']

export function IntelligenceMethodology({ report }: { report: IntelligenceReportData }) {
  const id = useId()
  const [selected, setSelected] = useState(0)
  const buttons = useRef<(HTMLButtonElement | null)[]>([])

  const moveTab = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next: number
    switch (event.key) {
      case 'ArrowRight': next = (index + 1) % tabs.length; break
      case 'ArrowLeft': next = (index + tabs.length - 1) % tabs.length; break
      case 'Home': next = 0; break
      case 'End': next = tabs.length - 1; break
      default: return
    }
    event.preventDefault()
    setSelected(next)
    buttons.current[next]?.focus()
  }

  const panels = [<Formulas report={report} />, <References />, <Limitations report={report} />]

  return (
    <details className="intel-panel intel-disclosure intel-methodology">
      <summary>
        <span className="intel-heading"><IntelligenceArt name="clipboard" /><strong>Metodologia, fontes e limitações</strong></span>
        <ChevronDown className="intel-chevron" size={19} aria-hidden="true" />
      </summary>
      <div className="intel-disclosure-body">
        <div className="intel-method-tabs" role="tablist" aria-label="Seções da metodologia">
          {tabs.map((tab, index) => (
            <button
              key={tab} id={`${id}-tab-${index}`} type="button" role="tab"
              aria-selected={selected === index} aria-controls={`${id}-panel-${index}`}
              tabIndex={selected === index ? 0 : -1}
              ref={(node) => { buttons.current[index] = node }}
              onClick={() => setSelected(index)} onKeyDown={(event) => moveTab(event, index)}
            >{tab}</button>
          ))}
        </div>
        {panels.map((panel, index) => (
          <div key={tabs[index]} className="intel-method-panel" id={`${id}-panel-${index}`} role="tabpanel" aria-labelledby={`${id}-tab-${index}`} tabIndex={0} hidden={selected !== index}>
            {panel}
          </div>
        ))}
      </div>
    </details>
  )
}

type FormulaValue = [label: string, value: number | null | undefined, format: (value: number) => string]

interface Formula {
  title: string
  expression: ReactNode
  explanation: string
  values: FormulaValue[]
}

function Formulas({ report }: { report: IntelligenceReportData }) {
  const data = report.saudeFinanceira
  const cash = report.questionarioUtilizado?.caixaDisponivel
  const formulas: Formula[] = [
    {
      title: 'Saldo operacional', expression: 'Receita base − despesa mensal',
      explanation: 'É uma medida gerencial simplificada do resultado mensal.',
      values: [['Receita base', data.receitaBaseMensal, formatBRL], ['Despesa mensal', data.despesaOperacionalMensal, formatBRL], ['Saldo', data.saldoOperacionalSimplificado, formatBRL]],
    },
    {
      title: 'Net burn', expression: 'máx(0, −saldo operacional)',
      explanation: 'O consumo líquido de caixa é zero quando a receita cobre a despesa.',
      values: [['Saldo operacional', data.saldoOperacionalSimplificado, formatBRL], ['Net burn', data.consumoCaixaNetBurn, formatBRL]],
    },
    {
      title: 'Runway', expression: 'Caixa disponível ÷ net burn',
      explanation: 'Sem prazo estimado quando não há consumo líquido de caixa.',
      values: [['Caixa disponível', cash, formatBRL], ['Net burn', data.consumoCaixaNetBurn, formatBRL], ['Runway', data.runwayMesesEstimado, months]],
    },
    {
      title: 'Ticket médio', expression: 'Receita base ÷ clientes ativos',
      explanation: 'Representa a receita mensal por cliente ativo.',
      values: [['Receita base', data.receitaBaseMensal, formatBRL], ['Ticket médio', data.ticketMedioEstimado, formatBRL]],
    },
    {
      title: 'Retenção anual', expression: <>(1 − churn mensal)<sup>12</sup></>,
      explanation: 'Estima a proporção de clientes retida em um ano a partir do churn mensal.',
      values: [['Churn mensal', data.churnMensalPercentual, formatPercent], ['Retenção anual', data.retencaoAnualEstimadaPercentual, formatPercent]],
    },
    {
      title: 'Payback', expression: 'CAC ÷ (ticket médio × margem bruta)',
      explanation: 'Estima o tempo para recuperar o custo de aquisição de um cliente.',
      values: [['CAC', data.cacEstimado, formatBRL], ['Ticket médio', data.ticketMedioEstimado, formatBRL], ['Margem bruta', data.margemBrutaPercentual, formatPercent], ['Payback', data.paybackMesesEstimado, months]],
    },
    {
      title: 'LTV', expression: '(Ticket médio × margem bruta) ÷ churn mensal',
      explanation: 'Estima o valor gerado durante o relacionamento com um cliente.',
      values: [['Ticket médio', data.ticketMedioEstimado, formatBRL], ['Margem bruta', data.margemBrutaPercentual, formatPercent], ['Churn mensal', data.churnMensalPercentual, formatPercent], ['LTV', data.ltvEstimado, formatBRL]],
    },
    {
      title: 'LTV/CAC', expression: 'LTV ÷ CAC',
      explanation: 'Compara o valor estimado do cliente com seu custo de aquisição.',
      values: [['LTV', data.ltvEstimado, formatBRL], ['CAC', data.cacEstimado, formatBRL], ['LTV/CAC', data.ltvCacEstimado, (value) => `${formatNumber(value, 2)}×`]],
    },
  ]
  const recorded = (data.formulasEPremissas ?? '').split(/(?<=\.)\s+(?=\p{Lu})/u).map((line) => line.trim()).filter(Boolean)
  const isFormula = /^(?:Saldo Operacional Simplificado|Runway|Ticket Médio|Payback estimado|LTV estimado)\s*=/
  const assumptions = recorded.filter((line) => !isFormula.test(line))
  const calculationNotes = recorded.filter((line) => isFormula.test(line))

  return (
    <>
      <div className="intel-formulas">
        {formulas.map(({ title, expression, explanation, values }) => (
          <article className="intel-formula" key={title}>
            <h3>{title}</h3>
            <code>{expression}</code>
            <p>{explanation}</p>
            {values.some(([, value]) => value != null) && (
              <dl>{values.map(([label, value, format]) => value != null && <div key={label}><dt>{label}</dt><dd>{format(value)}</dd></div>)}</dl>
            )}
          </article>
        ))}
      </div>
      {recorded.length > 0 && (
        <section className="intel-method-block">
          <h3>Premissas do diagnóstico</h3>
          {assumptions.length > 0 && <ul className="intel-method-copy">{assumptions.map((line, index) => <li key={index}>{line}</li>)}</ul>}
          {calculationNotes.length > 0 && (
            <details className="intel-disclosure intel-method-record"><summary>Ver registro de cálculo <ChevronDown className="intel-chevron" size={15} aria-hidden="true" /></summary>
              <ul className="intel-method-copy">{calculationNotes.map((line, index) => <li key={index}>{line}</li>)}</ul>
            </details>
          )}
        </section>
      )}
    </>
  )
}

function months(value: number) {
  return `${formatNumber(value)} meses`
}

function References() {
  return (
    <>
      <p className="intel-method-intro">As faixas de referência são orientativas e variam por segmento e estágio.</p>
      <ul className="intel-references">
        {allBenchmarks().map((benchmark) => {
          const unit = benchmark.unidade === 'meses' ? ' meses' : benchmark.unidade === 'multiplo' ? '×' : '%'
          const min = benchmark.min == null ? null : formatNumber(benchmark.min) + unit
          const max = benchmark.max == null ? null : formatNumber(benchmark.max) + unit
          const range = min && max ? `${min} a ${max}` : min ? `a partir de ${min}` : max ? `até ${max}` : null
          const market = benchmark.confianca === 'alta'
          return (
            <li key={benchmark.metrica + benchmark.contexto}>
              <div className="intel-reference-header">
                <h3>{benchmark.metrica}</h3>
                {range && <strong className="intel-reference-range">{range}</strong>}
                <span className="intel-origin" data-reference={market ? 'market' : 'heuristic'}>{market ? 'Referência de mercado' : 'Regra heurística'}</span>
              </div>
              <p>{benchmark.contexto}.</p>
              {benchmark.nota && <p className="intel-reference-note">{benchmark.nota}</p>}
              <a href={benchmark.fonte.url} target="_blank" rel="noreferrer">
                <strong>{benchmark.fonte.titulo}<ArrowUpRight size={15} aria-hidden="true" /></strong>
                <small>{benchmark.fonte.autor}</small>
              </a>
            </li>
          )
        })}
      </ul>
    </>
  )
}

function Limitations({ report }: { report: IntelligenceReportData }) {
  const limitations = report.visaoGeral.limitacoesDados

  return (
    <div className="intel-limitations">
      <section className="intel-method-block">
        <h3><AlertTriangle size={17} aria-hidden="true" />Limitações da ferramenta</h3>
        {report.avisoBetaCompleto && <p>{report.avisoBetaCompleto}</p>}
        <p>Para decisões relevantes, avalie os resultados com profissionais qualificados.</p>
      </section>
      <section className="intel-method-block intel-limitation-diagnosis">
        <h3>Limitações deste diagnóstico</h3>
        {limitations.length > 0
          ? <ul className="intel-method-copy">{limitations.map((item, index) => <li key={index}>{item}</li>)}</ul>
          : <p>O relatório não registrou limitações específicas.</p>}
        <div className="intel-limitation-decoration">
          <DashboardArtwork src={transparency} size={132} className="intel-art intel-limitation-art" />
        </div>
      </section>
    </div>
  )
}
