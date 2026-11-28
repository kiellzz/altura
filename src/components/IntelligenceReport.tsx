import { AlertCircle, AlertTriangle, Building2, CheckCircle2, ChevronDown, Info, RefreshCw } from 'lucide-react'
import { useState, type ReactNode, type Ref } from 'react'
import { formatBRL, formatNumber, formatPercent } from '../lib/formatters'
import type { CompetitorToWatch, FinancialIndicators, GrowthProjections, GrowthScenario, IntelligenceContextData, IntelligenceReportData } from '../lib/intelligenceApi'
import { InfoTooltip } from './InfoTooltip'
import { IntelligenceArt, type IntelligenceArtName } from './IntelligenceArt'
import { IntelligenceMethodology } from './IntelligenceMethodology'
import { IntelligenceQuality } from './IntelligenceQuality'

const terms = {
  receita: 'Usa o MRR (receita recorrente mensal) quando positivo. Caso contrário, usa a receita mensal positiva registrada.',
  saldo: 'Receita base menos a despesa operacional informada. O saldo simplificado não equivale ao lucro contábil.',
  margem: 'Percentual da receita que sobra após os custos diretos de entregar o produto ou serviço.',
  runway: 'Tempo estimado que o caixa sustenta a operação no ritmo atual de consumo.',
  burn: 'Consumo líquido mensal de caixa após descontar a receita das despesas.',
  cac: 'Custo médio de vendas e marketing para conquistar um novo cliente.',
  churn: 'Percentual de clientes que cancelam em um mês.',
  ltv: 'Valor estimado gerado por um cliente durante o relacionamento com a empresa.',
  payback: 'Tempo estimado para recuperar o custo de aquisição de um cliente.',
  retention: 'Parcela estimada de clientes que permanece após um ano, com base no churn mensal.',
}

const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' })

const recommendationArtwork: { art: IntelligenceArtName; pattern: RegExp }[] = [
  { art: 'funding', pattern: /\b(?:captacao|rodada|investidores|captar investimentos)\b/ },
  { art: 'growth', pattern: /\b(?:expansao|vendas|aquisicao de clientes|crescimento comercial|canais comerciais)\b/ },
  { art: 'product', pattern: /\b(?:produto|roadmap|funcionalidades|prototipo|mvp)\b/ },
  { art: 'finance', pattern: /\b(?:caixa|custos|despesas|margem|rentabilidade|financeir[oa]s?|burn|runway|payback)\b/ },
  { art: 'conversations', pattern: /\b(?:retencao|churn|cancelamentos|fidelizacao|renovacao)\b/ },
  { art: 'risk', pattern: /\b(?:riscos?|contingencia|compliance|conformidade)\b/ },
]

function recommendationArt(title: string): IntelligenceArtName {
  const normalized = title.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  const matches = recommendationArtwork.filter(({ pattern }) => pattern.test(normalized))
  return matches.length === 1 ? matches[0].art : 'compass'
}

export function IntelligenceReport({ report, context, example, titleRef, onUpdate }: {
  report: IntelligenceReportData
  context: IntelligenceContextData | null
  example: boolean
  titleRef: Ref<HTMLHeadingElement>
  onUpdate: () => void
}) {
  const overview = report.visaoGeral
  const competition = report.inteligenciaCompetitiva
  const generatedAt = new Date(report.dataGeracao)

  return (
    <div className="intel-report">
      <section className="intel-panel intel-report-header" aria-labelledby="intel-report-title">
        <div className="intel-heading">
          <IntelligenceArt name="core" size={50} />
          <div>
            <h2 id="intel-report-title" tabIndex={-1} ref={titleRef}>Diagnóstico estratégico</h2>
            <p>{context?.nomeStartup}{Number.isFinite(generatedAt.getTime()) && <>{context?.nomeStartup && <span aria-hidden="true"> · </span>}Gerado em <time dateTime={report.dataGeracao}>{dateTime.format(generatedAt)}</time></>}</p>
          </div>
        </div>
        <button className="button intel-quiet" type="button" onClick={onUpdate}><RefreshCw size={16} aria-hidden="true" />Atualizar dados</button>
        <p className="intel-preliminary"><AlertCircle size={16} aria-hidden="true" />{report.avisoBetaCurto || 'Análise preliminar assistida por IA. Resultados estimados e sujeitos a imprecisões.'}</p>
        {example && <p className="intel-notice"><AlertCircle size={16} aria-hidden="true" />Diagnóstico gerado a partir do preenchimento com dados de exemplo.</p>}
      </section>

      <div className="intel-overview-grid">
        <section className="intel-panel intel-executive">
          <Heading art="summary" title="Resumo executivo" />
          <p className="intel-lead">{overview.resumoExecutivo}</p>
          {(overview.pontosFortes.length > 0 || overview.pontosAtencao.length > 0) && (
            <div className="intel-points-grid">
              <Points tone="positive" title="Pontos fortes" items={overview.pontosFortes} />
              <Points tone="warning" title="Pontos de atenção" items={overview.pontosAtencao} />
            </div>
          )}
        </section>
        <IntelligenceQuality quality={report.qualidadeDados} />
      </div>

      <FinancialSection data={report.saudeFinanceira} />

      <details className="intel-panel intel-disclosure intel-competition">
        <summary><Heading art="risk" title="Contexto competitivo" description="Vantagens, riscos e posicionamento de mercado" as="strong" /><ChevronDown className="intel-chevron" size={19} aria-hidden="true" /></summary>
        <div className="intel-disclosure-body">
          <p className="intel-lead">{competition.contextualizacaoNicho}</p>
          <div className="intel-points-grid">
            <Points tone="positive" title="Potenciais vantagens competitivas" items={competition.potenciaisVantagensCompetitivas} />
            <Points tone="warning" title="Riscos e barreiras de mercado" items={competition.riscosMercado} />
          </div>
          <Points title="Oportunidades de posicionamento" items={competition.oportunidadesPosicionamento} />
          {competition.concorrentesIdentificados.length > 0 && (
            <div className="intel-competitors">
              <h3>Categorias e concorrentes identificados</h3>
              <ul>{competition.concorrentesIdentificados.map((item, index) => <li key={index}>{item}</li>)}</ul>
              <p>{competition.notaConcorrentesFontes}</p>
            </div>
          )}
          <CompetitorRadar competitors={competition.concorrentesParaAcompanhar} />
        </div>
      </details>

      <Projections key={report.id} projections={report.crescimentoEProjecoes} />

      <section className="intel-panel">
        <Heading art="compass" title="Recomendações estratégicas" description="Sugestões para avaliar no contexto da sua startup." />
        <div className="intel-recommendations">
          {report.recomendacoes.map((item, index) => {
            const priority = item.prioridade?.toLowerCase() ?? ''
            const tone = /\balta\b/.test(priority) ? 'high'
              : /\bm[eé]dia\b/.test(priority) ? 'medium'
              : /\bfutur[oa]s?\b/.test(priority) ? 'future' : undefined
            return (
              <article key={index} className="intel-recommendation">
                <div className="intel-rec-header">
                  <IntelligenceArt name={recommendationArt(item.titulo)} size={32} className="intel-rec-art" />
                  {item.prioridade && <span className="intel-priority" data-tone={tone}>{item.prioridade}</span>}
                </div>
                <h3>{item.titulo}</h3>
                <p>{item.descricao}</p>
                {item.justificativaEDados && (
                  <div className="intel-rec-basis">
                    <strong><IntelligenceArt name="core" size={17} />O que sustenta a sugestão</strong>
                    <p>{item.justificativaEDados}</p>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      </section>

      <IntelligenceMethodology report={report} />
    </div>
  )
}

function CompetitorRadar({ competitors }: { competitors?: CompetitorToWatch[] }) {
  return (
    <section className="intel-competitor-radar" aria-labelledby="intel-competitor-radar-title">
      <div className="intel-radar-heading">
        <IntelligenceArt name="radar" size={40} />
        <div>
          <h3 id="intel-competitor-radar-title">Concorrentes para acompanhar</h3>
          <p>Empresas com potencial sobreposição de mercado.</p>
        </div>
      </div>
      {competitors?.length ? (
        <>
          <ul className="intel-radar-grid" role="list">
            {competitors.map(({ nome, descricao }) => (
              <li key={nome}>
                <span className="intel-radar-company-icon"><Building2 size={16} aria-hidden="true" /></span>
                <div>
                  <h4>{nome}</h4>
                  <p>{descricao}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="intel-radar-note">
            <Info size={15} aria-hidden="true" />
            Sugestões preliminares, baseadas no conhecimento do modelo e nos dados informados, sem pesquisa externa. A sobreposição de mercado ainda precisa ser confirmada.
          </p>
        </>
      ) : (
        <p className="intel-radar-note intel-radar-empty">
          <Info size={15} aria-hidden="true" />
          {competitors
            ? 'Nenhuma empresa com potencial sobreposição foi identificada neste diagnóstico.'
            : 'Este diagnóstico não inclui sugestões de empresas. Atualize os dados para gerar um novo diagnóstico.'}
        </p>
      )}
    </section>
  )
}

function Heading({ art, title, description, as: Tag = 'h2' }: {
  art: IntelligenceArtName; title: string; description?: string; as?: 'h2' | 'strong'
}) {
  return <div className="intel-heading"><IntelligenceArt name={art} /><div><Tag>{title}</Tag>{description && <p>{description}</p>}</div></div>
}

function Points({ title, items, tone }: { title: string; items: string[]; tone?: 'positive' | 'warning' }) {
  if (!items.length) return null
  return (
    <div className="intel-points" data-tone={tone}>
      <h3>{tone === 'positive' ? <CheckCircle2 size={16} aria-hidden="true" /> : tone === 'warning' ? <AlertTriangle size={16} aria-hidden="true" /> : null}{title}</h3>
      <ul>{items.map((item, index) => <li key={index}>{item}</li>)}</ul>
    </div>
  )
}

interface MetricProps {
  label: string
  value: string
  origin: 'Informado' | 'Calculado' | 'Estimado'
  unavailable?: boolean
  tooltip?: string
  note?: ReactNode
  tone?: string
}

function Metric({ label, value, origin, unavailable, tooltip, note, tone }: MetricProps) {
  return (
    <div className="intel-metric" data-tone={tone} data-unavailable={unavailable || undefined}>
      <div className="intel-label-row"><h3>{label}</h3>{tooltip && <InfoTooltip label={label} text={tooltip} />}</div>
      <strong>{value}</strong>
      <span className="intel-origin">{unavailable ? 'Indisponível' : origin}</span>
      {note && <p>{note}</p>}
    </div>
  )
}

const runwayStatus: Record<FinancialIndicators['statusRunway'], string> = {
  sustentavel: 'Sem consumo líquido de caixa',
  confortavel: 'Confortável · 18 meses ou mais',
  alerta: 'Atenção · de 6 a menos de 18 meses',
  critico: 'Crítico · menos de 6 meses',
}

const months = (value: number | null | undefined) => value == null ? 'Não calculável' : `${formatNumber(value)} meses`
const multiple = (value: number | null | undefined) => value == null ? 'Não calculável' : `${formatNumber(value, 2)}×`

function FinancialSection({ data }: { data: FinancialIndicators }) {
  const positiveRevenue = data.receitaBaseMensal > 0
  const sustainable = data.statusRunway === 'sustentavel'
  const runwayUnavailable = data.runwayMesesEstimado == null && !sustainable
  const balance = data.saldoOperacionalSimplificado
  const extra: MetricProps[] = [
    { label: 'Despesa mensal', value: formatBRL(data.despesaOperacionalMensal), origin: 'Informado', unavailable: data.despesaOperacionalMensal == null },
    { label: 'Net burn', value: data.consumoCaixaNetBurn == null ? 'Não calculável' : `${formatBRL(data.consumoCaixaNetBurn)} / mês`, origin: 'Calculado', tooltip: terms.burn, unavailable: data.consumoCaixaNetBurn == null },
    { label: 'CAC', value: formatBRL(data.cacEstimado), origin: 'Informado', tooltip: terms.cac, unavailable: data.cacEstimado == null },
    { label: 'Churn mensal', value: formatPercent(data.churnMensalPercentual), origin: 'Informado', tooltip: terms.churn, unavailable: data.churnMensalPercentual == null },
    { label: 'Ticket médio', value: data.ticketMedioEstimado == null ? 'Não calculável' : formatBRL(data.ticketMedioEstimado), origin: 'Estimado', note: 'Receita média mensal por cliente', unavailable: data.ticketMedioEstimado == null },
    { label: 'Retenção anual', value: data.retencaoAnualEstimadaPercentual == null ? 'Não calculável' : formatPercent(data.retencaoAnualEstimadaPercentual), origin: 'Estimado', tooltip: terms.retention, unavailable: data.retencaoAnualEstimadaPercentual == null },
    { label: 'Payback', value: months(data.paybackMesesEstimado), origin: 'Estimado', tooltip: terms.payback, unavailable: data.paybackMesesEstimado == null },
    { label: 'LTV', value: data.ltvEstimado == null ? 'Não calculável' : formatBRL(data.ltvEstimado), origin: 'Estimado', tooltip: terms.ltv, unavailable: data.ltvEstimado == null },
    { label: 'LTV/CAC', value: multiple(data.ltvCacEstimado), origin: 'Estimado', tooltip: 'Relação entre o valor estimado de um cliente e o custo para adquiri-lo.', unavailable: data.ltvCacEstimado == null },
  ]
  return (
    <section className="intel-panel intel-finance">
      <Heading art="finance" title="Saúde financeira" />
      <div className="intel-metrics">
        <Metric label="Receita base mensal" value={positiveRevenue ? formatBRL(data.receitaBaseMensal) : 'Sem receita positiva'} origin="Informado" unavailable={!positiveRevenue} tooltip={terms.receita} />
        <Metric label="Saldo operacional" value={formatBRL(balance)} origin="Calculado" tooltip={terms.saldo} unavailable={balance == null} tone={balance < 0 ? 'negative' : undefined} note={balance == null ? undefined : balance < 0 ? 'Receita abaixo da despesa mensal' : balance > 0 ? 'Receita acima da despesa mensal' : 'Receita igual à despesa mensal'} />
        <Metric label="Margem bruta" value={formatPercent(data.margemBrutaPercentual)} origin="Informado" tooltip={terms.margem} unavailable={data.margemBrutaPercentual == null} />
        <Metric label="Runway" value={sustainable && data.runwayMesesEstimado == null ? 'Sustentável' : months(data.runwayMesesEstimado)} origin="Estimado" tooltip={terms.runway} unavailable={runwayUnavailable} tone={data.statusRunway} note={runwayUnavailable ? undefined : runwayStatus[data.statusRunway]} />
      </div>
      {!positiveRevenue && <p className="intel-notice"><AlertCircle size={16} aria-hidden="true" />Sem receita positiva na base do diagnóstico, os indicadores calculados usam receita zero como premissa.</p>}
      <details className="intel-disclosure intel-inline">
        <summary><span className="intel-summary-label"><IntelligenceArt name="units" size={26} />Outras métricas e unit economics</span><ChevronDown className="intel-chevron" size={17} aria-hidden="true" /></summary>
        <div className="intel-disclosure-body">
          <div className="intel-metrics intel-metrics-detail">{extra.map((metric) => <Metric key={metric.label} {...metric} />)}</div>
          {data.alertaRetencao && <p className="intel-notice"><AlertTriangle size={16} aria-hidden="true" />{data.alertaRetencao}</p>}
          {data.renovacaoInformadaPercentual != null && <p>Renovação informada de {formatPercent(data.renovacaoInformadaPercentual)} em contratos. Compare com a retenção de clientes com cautela.</p>}
          {data.alertaSanidadeUnitEconomics && <p className="intel-notice"><AlertTriangle size={16} aria-hidden="true" />{data.alertaSanidadeUnitEconomics}</p>}
        </div>
      </details>
    </section>
  )
}

function Projections({ projections }: { projections: GrowthProjections }) {
  const [selection, select] = useState('Conservador')
  const current = projections.cenarios.find((scenario) => scenario.cenario === selection) ?? projections.cenarios[0]
  return (
    <section className="intel-panel intel-projections">
      <Heading art="growth" title="Projeção de 12 meses" description={projections.possuiDadosProjecao && current ? 'Simulações condicionadas às premissas de cada cenário.' : undefined} />
      {projections.possuiDadosProjecao && current ? (
        <>
          <fieldset className="intel-scenarios">
            <legend className="sr-only">Cenário da projeção</legend>
            {projections.cenarios.map(({ cenario }) => (
              <label key={cenario} data-scenario={cenario}>
                <input type="radio" name="intel-scenario" value={cenario} checked={current.cenario === cenario} onChange={() => select(cenario)} />
                <span>{cenario}</span>
              </label>
            ))}
          </fieldset>
          <div className="intel-scenario" key={current.cenario}>
            <dl className="intel-premises">
              <div><dt>Crescimento mensal</dt><dd>{formatPercent(current.taxaCrescimentoMensalPercentual)}</dd></div>
              <div><dt>Churn mensal</dt><dd>{formatPercent(current.churnMensalPercentual)}</dd></div>
              <div><dt>CAC</dt><dd>{formatBRL(current.cacEstimado)}</dd></div>
            </dl>
            <div className="intel-metrics intel-projected-metrics">
              <Metric label="Receita mensal em 12 meses" value={formatBRL(current.receitaProjetada12m)} origin="Estimado" unavailable={current.receitaProjetada12m == null} />
              <Metric label="Saldo mensal em 12 meses" value={formatBRL(current.saldoOperacionalProjetado12m)} origin="Estimado" unavailable={current.saldoOperacionalProjetado12m == null} note="Receita simulada menos despesa revisada" />
              <Metric label="Caixa ao fim de 12 meses" value={formatBRL(current.caixaProjetado12m)} origin="Estimado" unavailable={current.caixaProjetado12m == null} tone="highlight" />
              <Metric label="Múltiplo da receita atual" value={multiple(current.multiploReceitaAtual12m)} origin="Estimado" unavailable={current.multiploReceitaAtual12m == null} note="Receita final dividida pela atual" />
            </div>
          </div>
          <ProjectedExpense scenario={current} notice={projections.avisoSimulacao} />
        </>
      ) : (
        <div className="intel-qualitative">
          <h3>Dados insuficientes para projeções numéricas</h3>
          <p>{projections.analiseQualitativa || 'Revise os dados do perfil e gere um novo diagnóstico quando houver uma base de receita.'}</p>
        </div>
      )}
    </section>
  )
}

function ProjectedExpense({ scenario, notice }: { scenario: GrowthScenario; notice: string }) {
  // The report combines the calculation and caveats in one field, including in saved reports.
  const sentences = notice?.trim().split(/(?<=[.!?])\s+(?=\p{Lu})/u).filter(Boolean) ?? []
  const isBase = scenario.cenario === 'Base'
  const isFormula = (sentence: string) => /^Despesa mensal\s*=/i.test(sentence)
  const isBasePremise = (sentence: string) => /^A taxa Base replica o histórico informado/i.test(sentence)
  const isAggressiveGrowthWarning = (sentence: string) => /^(?:Aviso:\s*)?O crescimento Base é agressivo\b/i.test(sentence)
  const formulas = sentences.filter(isFormula)
  const caveats = sentences.filter((sentence) =>
    !isFormula(sentence) && !isBasePremise(sentence) && (isBase || !isAggressiveGrowthWarning(sentence)))
  const basePremises = isBase ? sentences.filter(isBasePremise) : []
  const multipleValue = scenario.multiploReceitaAtual12m
  const hasScenarioDetails = Boolean(scenario.descricaoPremissas) || multipleValue != null

  return (
    <section className="intel-projected-expense" aria-labelledby="intel-projected-expense-title">
      <div className="intel-expense-summary">
        <div className="intel-expense-value">
          <h3 id="intel-projected-expense-title">Despesa final mensal</h3>
          <strong>{formatBRL(scenario.despesaFinalMensal)}</strong>
          <span className="intel-origin">{scenario.despesaFinalMensal == null ? 'Indisponível' : 'Estimado'}</span>
        </div>
        <p>A estimativa soma a despesa base, os custos de aquisição e reposição de clientes perdidos por churn, os custos variáveis conforme a margem bruta e o investimento opcional em marketing e vendas.</p>
      </div>

      {(formulas.length > 0 || basePremises.length > 0 || hasScenarioDetails) && (
        <details className="intel-disclosure intel-expense-details">
          <summary>Ver cálculo <ChevronDown className="intel-chevron" size={17} aria-hidden="true" /></summary>
          <div className="intel-expense-calculation">
            {formulas.map((item, index) => <p className="intel-expense-formula" key={index}>{item}</p>)}
            {basePremises.map((item, index) => <p key={index}>{item}</p>)}
            {hasScenarioDetails && (
              <dl>
                {scenario.descricaoPremissas && <div><dt>Premissa do cenário {scenario.cenario}</dt><dd>{scenario.descricaoPremissas}</dd></div>}
                {multipleValue != null && <div><dt>Receita final / receita atual</dt><dd className="intel-expense-ratio">{multiple(multipleValue)}</dd></div>}
              </dl>
            )}
          </div>
        </details>
      )}

      {caveats.length > 0 && (
        <div className="intel-expense-caveats">
          <AlertTriangle size={16} aria-hidden="true" />
          <div>
            <h4>Ressalvas da simulação</h4>
            {caveats.map((item, index) => <p key={index}>{item}</p>)}
          </div>
        </div>
      )}
    </section>
  )
}
