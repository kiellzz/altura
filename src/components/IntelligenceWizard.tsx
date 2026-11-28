import { AlertCircle, ArrowLeft, ArrowRight, Check, ChevronDown, Pencil, WandSparkles } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type ReactNode, type Ref } from 'react'
import { formatBRL, formatPercent } from '../lib/formatters'
import { type IntelligenceContextData, type QuestionnaireData } from '../lib/intelligenceApi'
import { InfoTooltip } from './InfoTooltip'
import { IntelligenceArt, type IntelligenceArtName } from './IntelligenceArt'
import { OptionalFieldLabel } from './OptionalFieldLabel'
import { StartupNumberInput } from './StartupNumberInput'

export function createDraft(saved?: QuestionnaireData | null) {
  return {
    despesaOperacionalMensal: saved?.despesaOperacionalMensal?.toString() ?? '',
    caixaDisponivel: saved?.caixaDisponivel?.toString() ?? '',
    investimentoMarketingVendasMensal: saved?.investimentoMarketingVendasMensal?.toString() ?? '',
    margemBrutaPercentual: saved?.margemBrutaPercentual?.toString() ?? '',
    cacEstimado: saved?.cacEstimado?.toString() ?? '',
    churnMensalPercentual: saved?.churnMensalPercentual?.toString() ?? '',
    evolucaoFaturamento: saved?.evolucaoFaturamento ?? 'crescimento_consistente',
    prioridadePrincipal: saved?.prioridadePrincipal ?? 'acelerar_crescimento',
    nichoEspecifico: saved?.nichoEspecifico ?? '',
    publicoAlvoRegiao: saved?.publicoAlvoRegiao ?? '',
    diferencialCompetitivo: saved?.diferencialCompetitivo ?? '',
  }
}

export type IntelligenceDraft = ReturnType<typeof createDraft>
type DraftField = keyof IntelligenceDraft
type FieldErrors = Partial<Record<DraftField, string>>
type NumberField = 'despesaOperacionalMensal' | 'caixaDisponivel' | 'investimentoMarketingVendasMensal' | 'margemBrutaPercentual' | 'cacEstimado' | 'churnMensalPercentual'

const steps = ['Finanças', 'Tração e objetivos', 'Mercado', 'Revisão']

const evolutionOptions = [
  { value: 'crescimento_consistente', label: 'Crescimento consistente', note: 'Receita subindo mês a mês' },
  { value: 'estavel', label: 'Relativamente estável', note: 'Variações pequenas' },
  { value: 'oscilando', label: 'Oscilando', note: 'Altas e baixas recorrentes' },
  { value: 'em_queda', label: 'Em queda', note: 'Redução recente da receita' },
  { value: 'nao_informado', label: 'Sem histórico ou pré-receita', note: 'Ainda não há dados suficientes' },
] as const

const priorityOptions = [
  { value: 'acelerar_crescimento', label: 'Acelerar crescimento', note: 'Ampliar base e volume de vendas' },
  { value: 'reduzir_custos', label: 'Reduzir custos', note: 'Ganhar eficiência e preservar caixa' },
  { value: 'captar_investimentos', label: 'Captar investimentos', note: 'Preparar a rodada e suas métricas' },
  { value: 'aquisicao_clientes', label: 'Aumentar aquisição de clientes', note: 'Desenvolver canais comerciais' },
  { value: 'retencao_clientes', label: 'Melhorar retenção de clientes', note: 'Reduzir cancelamentos' },
  { value: 'aumentar_rentabilidade', label: 'Aumentar a rentabilidade', note: 'Melhorar margens e equilíbrio' },
] as const

const financeFields = {
  despesaOperacionalMensal: { label: 'Despesa operacional mensal', hint: 'Some folha, infraestrutura, impostos e demais custos recorrentes.', required: true },
  caixaDisponivel: { label: 'Caixa disponível', hint: 'Considere o saldo disponível da empresa, sem aportes futuros.', required: true },
  investimentoMarketingVendasMensal: { label: 'Investimento adicional em marketing e vendas', hint: 'Entra na despesa projetada quando a prioridade é expansão nacional.', required: false },
  margemBrutaPercentual: { label: 'Margem bruta', tooltip: 'Percentual da receita que sobra após os custos diretos de entregar o produto ou serviço.', required: false, percent: true },
  cacEstimado: { label: 'CAC estimado', tooltip: 'Custo médio de vendas e marketing para conquistar um novo cliente.', required: false },
  churnMensalPercentual: { label: 'Churn mensal', tooltip: 'Percentual de clientes que cancelam em um mês.', required: false, percent: true },
} satisfies Record<NumberField, { label: string; hint?: string; tooltip?: string; required: boolean; percent?: boolean }>

const numberFields = Object.keys(financeFields) as NumberField[]
const marketFields = ['nichoEspecifico', 'publicoAlvoRegiao', 'diferencialCompetitivo'] as const

function validate(draft: IntelligenceDraft, step: number) {
  const errors: FieldErrors = {}
  if (step === 1 || step === 4) {
    numberFields.forEach((key) => {
      const field = financeFields[key]
      const value = draft[key].trim()
      if (!value) {
        if (field.required) errors[key] = key === 'caixaDisponivel' ? 'Informe o saldo disponível em caixa.' : 'Informe a despesa operacional mensal.'
        return
      }
      const number = Number(value)
      const percent = 'percent' in field
      if (!Number.isFinite(number) || number < 0 || (percent && number > 100)) {
        errors[key] = percent ? 'Informe um percentual entre 0% e 100%.' : 'Informe um valor maior ou igual a zero.'
      }
    })
  }
  if (step === 3 || step === 4) {
    if (draft.nichoEspecifico.trim().length < 3) errors.nichoEspecifico = 'Informe o nicho específico com pelo menos 3 caracteres.'
    if (draft.publicoAlvoRegiao.trim().length < 3) errors.publicoAlvoRegiao = 'Informe o público e a região com pelo menos 3 caracteres.'
  }
  return errors
}

function optionalNumber(value: string) {
  return value.trim() ? Number(value) : null
}

function payloadFrom(draft: IntelligenceDraft): QuestionnaireData {
  return {
    despesaOperacionalMensal: Number(draft.despesaOperacionalMensal),
    caixaDisponivel: Number(draft.caixaDisponivel),
    investimentoMarketingVendasMensal: optionalNumber(draft.investimentoMarketingVendasMensal),
    margemBrutaPercentual: optionalNumber(draft.margemBrutaPercentual),
    cacEstimado: optionalNumber(draft.cacEstimado),
    churnMensalPercentual: optionalNumber(draft.churnMensalPercentual),
    evolucaoFaturamento: draft.evolucaoFaturamento,
    prioridadePrincipal: draft.prioridadePrincipal,
    nichoEspecifico: draft.nichoEspecifico.trim(),
    publicoAlvoRegiao: draft.publicoAlvoRegiao.trim(),
    diferencialCompetitivo: draft.diferencialCompetitivo.trim() || null,
  }
}

interface WizardProps {
  context: IntelligenceContextData
  draft: IntelligenceDraft
  savedDraft: IntelligenceDraft | null
  step: number
  example: boolean
  analysisError: { message: string; fields?: Record<string, string> } | null
  onStep: (step: number) => void
  onDraft: (draft: IntelligenceDraft) => void
  onExample: () => void
  onClearError: () => void
  onGenerate: (payload: QuestionnaireData) => void
  onReport?: () => void
}

export function IntelligenceWizard({
  context, draft, savedDraft, step, example, analysisError,
  onStep, onDraft, onExample, onClearError, onGenerate, onReport,
}: WizardProps) {
  const [errors, setErrors] = useState<FieldErrors>({})
  const heading = useRef<HTMLHeadingElement>(null)
  const pendingFocus = useRef<string | null>(null)
  const failure = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (pendingFocus.current === 'heading') {
      heading.current?.focus()
      pendingFocus.current = null
    } else if (pendingFocus.current) {
      document.getElementById(pendingFocus.current)?.focus()
      pendingFocus.current = null
    }
  }, [step, errors])

  useEffect(() => {
    if (analysisError) failure.current?.focus()
  }, [analysisError])

  const move = (next: number) => {
    pendingFocus.current = 'heading'
    onStep(next)
  }

  const update = <Key extends DraftField>(key: Key, value: IntelligenceDraft[Key]) => {
    onDraft({ ...draft, [key]: value })
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const fillExample = () => {
    const revenue = context.mrr && context.mrr > 0 ? context.mrr : context.receitaMensal && context.receitaMensal > 0 ? context.receitaMensal : 75000
    const expenses = Math.round(revenue * .82)
    const location = [context.cidade, context.estado].filter(Boolean).join('/') || 'Brasil'
    const sector = context.segmentoPrincipal || 'tecnologia B2B'
    onDraft({
      ...draft,
      despesaOperacionalMensal: String(expenses),
      caixaDisponivel: String(expenses * 9),
      margemBrutaPercentual: '72',
      cacEstimado: '1800',
      churnMensalPercentual: '2.3',
      evolucaoFaturamento: 'crescimento_consistente',
      prioridadePrincipal: 'captar_investimentos',
      nichoEspecifico: `Plataforma B2B no segmento de ${sector}, com receita recorrente e foco em ganho de eficiência operacional.`,
      publicoAlvoRegiao: `Pequenas e médias empresas de ${location}, com expansão planejada para o mercado brasileiro.`,
      diferencialCompetitivo: 'Tecnologia proprietária, implantação rápida e acompanhamento consultivo orientado por dados.',
    })
    setErrors({})
    onClearError()
    onExample()
    move(4)
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const issues = validate(draft, step)
    const first = Object.keys(issues)[0] as DraftField | undefined
    if (first) {
      pendingFocus.current = `intel-${first}`
      setErrors(issues)
      if (step === 4) onStep(marketFields.some((key) => key === first) ? 3 : 1)
      return
    }
    if (step < 4) move(step + 1)
    else onGenerate(payloadFrom(draft))
  }

  const editServerField = () => {
    const fields = analysisError?.fields
    if (!fields) return
    const first = [...numberFields, ...marketFields].find((field) => fields[field])
    if (!first) return
    setErrors(fields)
    pendingFocus.current = `intel-${first}`
    onClearError()
    onStep(marketFields.some((key) => key === first) ? 3 : 1)
  }

  const renderNumber = (key: NumberField) => {
    const field = financeFields[key]
    const percent = 'percent' in field
    return (
      <WizardField
        id={key} label={field.label} optional={!field.required}
        hint={'hint' in field ? field.hint : undefined}
        tooltip={'tooltip' in field ? field.tooltip : undefined}
        error={errors[key]} imported={Boolean(!example && savedDraft?.[key] && savedDraft[key] === draft[key])}
      >
        <StartupNumberInput
          id={`intel-${key}`} formato={percent ? 'percentual' : 'moeda'}
          localizado value={draft[key]} onValueChange={(value) => update(key, value)}
          required={field.required} aria-invalid={Boolean(errors[key])}
          aria-label={`${field.label} (${percent ? 'em percentual' : 'em reais'})`}
          aria-describedby={errors[key] ? `intel-${key}-error` : 'hint' in field ? `intel-${key}-hint` : undefined}
        />
      </WizardField>
    )
  }

  return (
    <div className="intel-wizard-grid" data-step={step}>
      <section className="intel-panel intel-wizard" aria-labelledby="intel-wizard-title">
        <div className="intel-wizard-header">
          <div className="intel-heading">
            <IntelligenceArt name="clipboard" />
            <div><h2 id="intel-wizard-title">{onReport ? 'Atualizar dados do diagnóstico' : 'Preparar diagnóstico'}</h2><p>Complete as informações que a Intelligence usará junto aos dados do perfil.</p></div>
          </div>
          {onReport && <button className="button intel-quiet" type="button" onClick={onReport}><ArrowLeft size={15} aria-hidden="true" />Ver relatório</button>}
        </div>
        <ol className="intel-steps" aria-label="Etapas do diagnóstico">
          {steps.map((label, index) => (
            <li key={label} aria-current={step === index + 1 ? 'step' : undefined} className={step > index + 1 ? 'is-done' : undefined}>
              <span className="intel-step-number">{step > index + 1 ? <Check size={14} aria-hidden="true" /> : index + 1}</span>
              <span>{label}</span>
            </li>
          ))}
        </ol>

        {example && <p className="intel-notice"><AlertCircle size={16} aria-hidden="true" />O preenchimento de demonstração usa valores ilustrativos. Revise-os antes de gerar um diagnóstico da sua startup.</p>}

        {analysisError && (
          <div className="intel-error" ref={failure} tabIndex={-1}>
            <p role="alert"><AlertCircle size={17} aria-hidden="true" />{analysisError.message}</p>
            {analysisError.fields && [...numberFields, ...marketFields].some((key) => analysisError.fields?.[key]) && (
              <button className="intel-text-button" type="button" onClick={editServerField}>Revisar campos sinalizados</button>
            )}
          </div>
        )}

        <form className="intel-form" noValidate onSubmit={submit}>
          <div className="intel-step-content" key={step}>
            {step === 1 && (
              <>
                <StepTitle title="Custos e caixa" art="finance" heading={heading} />
                <div className="intel-fields">
                  {renderNumber('despesaOperacionalMensal')}
                  {renderNumber('caixaDisponivel')}
                  <div className="intel-field-wide">{renderNumber('investimentoMarketingVendasMensal')}</div>
                </div>
                <div className="intel-subgroup">
                  <div className="intel-heading"><IntelligenceArt name="units" size={32} /><div><h4>Eficiência e retenção</h4><p>Preencha os indicadores disponíveis para aprofundar a análise.</p></div></div>
                  <div className="intel-fields">{renderNumber('margemBrutaPercentual')}{renderNumber('cacEstimado')}{renderNumber('churnMensalPercentual')}</div>
                </div>
              </>
            )}
            {step === 2 && (
              <>
                <StepTitle title="Faturamento e prioridade" art="growth" heading={heading} />
                <Choices title="Evolução do faturamento nos últimos três meses" name="intel-revenue" options={evolutionOptions} value={draft.evolucaoFaturamento} onChange={(value) => update('evolucaoFaturamento', value)} />
                <Choices title="Prioridade da startup" name="intel-priority" options={priorityOptions} value={draft.prioridadePrincipal} onChange={(value) => update('prioridadePrincipal', value)} />
              </>
            )}
            {step === 3 && (
              <>
                <StepTitle title="Posicionamento de mercado" art="compass" heading={heading} />
                <div className="intel-fields">
                  <WizardField id="nichoEspecifico" label="Nicho específico" hint={context.segmentoPrincipal ? `Segmento cadastrado: ${context.segmentoPrincipal}` : undefined} error={errors.nichoEspecifico} imported={Boolean(!example && savedDraft?.nichoEspecifico && savedDraft.nichoEspecifico === draft.nichoEspecifico)}>
                    <textarea id="intel-nichoEspecifico" rows={3} maxLength={300} required aria-invalid={Boolean(errors.nichoEspecifico)} aria-describedby={errors.nichoEspecifico ? 'intel-nichoEspecifico-error' : context.segmentoPrincipal ? 'intel-nichoEspecifico-hint' : undefined} value={draft.nichoEspecifico} onChange={(event) => update('nichoEspecifico', event.target.value)} />
                  </WizardField>
                  <WizardField id="publicoAlvoRegiao" label="Público-alvo e região" error={errors.publicoAlvoRegiao} imported={Boolean(!example && savedDraft?.publicoAlvoRegiao && savedDraft.publicoAlvoRegiao === draft.publicoAlvoRegiao)}>
                    <textarea id="intel-publicoAlvoRegiao" rows={3} maxLength={300} required aria-invalid={Boolean(errors.publicoAlvoRegiao)} aria-describedby={errors.publicoAlvoRegiao ? 'intel-publicoAlvoRegiao-error' : undefined} value={draft.publicoAlvoRegiao} onChange={(event) => update('publicoAlvoRegiao', event.target.value)} />
                  </WizardField>
                  <div className="intel-field-wide">
                    <WizardField id="diferencialCompetitivo" label="Diferencial competitivo" optional error={errors.diferencialCompetitivo} imported={Boolean(!example && savedDraft?.diferencialCompetitivo && savedDraft.diferencialCompetitivo === draft.diferencialCompetitivo)}>
                      <textarea id="intel-diferencialCompetitivo" rows={3} maxLength={500} value={draft.diferencialCompetitivo} aria-invalid={Boolean(errors.diferencialCompetitivo)} aria-describedby={errors.diferencialCompetitivo ? 'intel-diferencialCompetitivo-error' : undefined} onChange={(event) => update('diferencialCompetitivo', event.target.value)} />
                      <small className="intel-char-count">{draft.diferencialCompetitivo.length}/500</small>
                    </WizardField>
                  </div>
                </div>
              </>
            )}
            {step === 4 && (
              <>
                <StepTitle title="Revise antes de gerar" art="summary" heading={heading} />
                <details className="intel-example intel-mobile-review-profile">
                  <summary>Conferir dados importados do perfil<ChevronDown size={16} aria-hidden="true" /></summary>
                  <ProfileValues context={context} />
                </details>
                <Review draft={draft} onEdit={move} />
              </>
            )}
          </div>
          <div className="intel-wizard-actions">
            {step > 1 && <button type="button" className="button intel-quiet" onClick={() => move(step - 1)}><ArrowLeft size={16} aria-hidden="true" />Voltar</button>}
            <button type="submit" className="button intel-primary">
              {step === 4 ? <><IntelligenceArt name="core" size={21} />{analysisError ? 'Tentar gerar novamente' : 'Gerar diagnóstico com IA'}</> : <>{step === 3 ? 'Revisar dados' : 'Continuar'}<ArrowRight size={17} aria-hidden="true" /></>}
            </button>
          </div>
        </form>
      </section>
      <aside className="intel-wizard-aside">
        <section className="intel-panel intel-context">
          <div className="intel-heading"><IntelligenceArt name="summary" size={36} /><div><h2>Dados do perfil</h2><span className="intel-origin">Importados da Altura</span></div></div>
          <p className="intel-context-name">{context.nomeStartup}</p>
          {context.segmentoPrincipal && <p className="intel-context-sector">{context.segmentoPrincipal}</p>}
          <ProfileValues context={context} />
        </section>
        <details className="intel-example">
          <summary>Testar com dados de exemplo<ChevronDown size={16} aria-hidden="true" /></summary>
          <p>Substitui as respostas indicadas por valores ilustrativos e abre a revisão.</p>
          <button type="button" className="button intel-quiet" onClick={fillExample}><WandSparkles size={16} aria-hidden="true" />Preencher exemplo</button>
        </details>
      </aside>
    </div>
  )
}

function ProfileValues({ context }: { context: IntelligenceContextData }) {
  return <Values rows={[
    ['Receita mensal', formatBRL(context.receitaMensal)],
    [<span className="intel-label-row">MRR <InfoTooltip label="MRR" text="Receita recorrente mensal registrada no perfil da startup." /></span>, formatBRL(context.mrr)],
    ['Clientes ativos', context.clientesAtivos ?? 'Não informado'],
    ['Pilotos ativos', context.pilotosAtivos ?? 'Não informado'],
    ['Crescimento mensal', formatPercent(context.crescimentoMensal)],
    ['Meta de captação', formatBRL(context.metaCaptacao)],
  ]} />
}

function StepTitle({ title, art, heading }: { title: string; art: IntelligenceArtName; heading: Ref<HTMLHeadingElement> }) {
  return <div className="intel-heading intel-step-heading"><IntelligenceArt name={art} size={36} /><h3 tabIndex={-1} ref={heading}>{title}</h3></div>
}

function WizardField({ id, label, hint, tooltip, optional, imported, error, children }: {
  id: DraftField; label: string; hint?: string; tooltip?: string; optional?: boolean; imported?: boolean; error?: string; children: ReactNode
}) {
  return (
    <div className="intel-field">
      <div className="intel-label-row">
        <label htmlFor={`intel-${id}`}>{label}</label>
        {optional && <OptionalFieldLabel />}
        {tooltip && <InfoTooltip label={label} text={tooltip} />}
      </div>
      {hint && <p className="intel-field-hint" id={`intel-${id}-hint`}>{hint}</p>}
      {children}
      {imported && <small className="intel-field-source"><Check size={13} aria-hidden="true" />Resposta anterior</small>}
      {error && <p className="intel-field-error" role="alert" id={`intel-${id}-error`}>{error}</p>}
    </div>
  )
}

function Choices<Value extends string>({ title, name, options, value, onChange }: {
  title: string; name: string; options: readonly { value: Value; label: string; note: string }[]; value: Value; onChange: (value: Value) => void
}) {
  return (
    <fieldset className="intel-choice-field">
      <legend>{title}</legend>
      <div className="intel-choices">
        {options.map((option) => (
          <label key={option.value} className="intel-choice">
            <input type="radio" name={name} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} />
            <span><strong>{option.label}</strong><small>{option.note}</small></span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function Values({ rows }: { rows: [ReactNode, ReactNode][] }) {
  return <dl className="intel-values">{rows.map(([label, value], index) => <div key={index}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
}

function Review({ draft, onEdit }: { draft: IntelligenceDraft; onEdit: (step: number) => void }) {
  const groups: { title: string; step: number; rows: [ReactNode, ReactNode][] }[] = [
    { title: 'Finanças', step: 1, rows: numberFields.map((field) => [
      financeFields[field].label,
      'percent' in financeFields[field] ? formatPercent(optionalNumber(draft[field])) : formatBRL(optionalNumber(draft[field])),
    ]) },
    { title: 'Tração e objetivos', step: 2, rows: [
      ['Faturamento', evolutionOptions.find((option) => option.value === draft.evolucaoFaturamento)?.label],
      ['Prioridade', priorityOptions.find((option) => option.value === draft.prioridadePrincipal)?.label],
    ] },
    { title: 'Mercado', step: 3, rows: [
      ['Nicho', draft.nichoEspecifico.trim() || 'Não informado'],
      ['Público e região', draft.publicoAlvoRegiao.trim() || 'Não informado'],
      ['Diferencial', draft.diferencialCompetitivo.trim() || 'Não informado'],
    ] },
  ]

  return (
    <div className="intel-review">
      {groups.map((group) => (
        <section key={group.step}>
          <header><h4>{group.title}</h4><button className="intel-text-button" type="button" aria-label={`Editar ${group.title.toLowerCase()}`} onClick={() => onEdit(group.step)}><Pencil size={14} aria-hidden="true" />Editar</button></header>
          <Values rows={group.rows} />
        </section>
      ))}
    </div>
  )
}
