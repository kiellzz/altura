import { ChevronDown } from 'lucide-react'
import { z } from 'zod'
import type { ReactNode } from 'react'
import financialArtwork from '../assets/startup-finalization/financial.svg'
import tractionArtwork from '../assets/startup-finalization/traction.svg'
import { mesAtual, mesReferenciaMinima } from '../utils/datas'
import { DashboardArtwork } from './DashboardArtwork'
import { InfoTooltip } from './InfoTooltip'
import { OptionalFieldLabel } from './OptionalFieldLabel'
import { StartupNumberInput } from './StartupNumberInput'

export interface StartupTractionValues {
  mesReferencia: string
  receitaMensal: string
  mrr: string
  clientesAtivos: string
  pilotosAtivos: string
  crescimentoMensal: string
  evidenciaTracao: string
}

const optionalNonNegativeNumber = z.union([
  z.literal(''),
  z.coerce.number().min(0, 'Use um valor maior ou igual a zero.'),
])

export const startupTractionSchema = z.object({
  mesReferencia: z.string()
    .regex(/^\d{4}-\d{2}$/, 'Informe o mês de referência.')
    .refine((value) => value >= mesReferenciaMinima(), 'Use um mês de referência dos últimos 12 meses.')
    .refine((value) => value <= mesAtual(), 'O mês de referência não pode ser futuro.'),
  receitaMensal: optionalNonNegativeNumber,
  mrr: optionalNonNegativeNumber,
  clientesAtivos: z.union([
    z.literal(''),
    z.coerce.number().int('Informe um número inteiro.').min(0, 'Use um valor maior ou igual a zero.'),
  ]),
  pilotosAtivos: z.union([
    z.literal(''),
    z.coerce.number().int('Informe um número inteiro.').min(0, 'Use um valor maior ou igual a zero.'),
  ]),
  crescimentoMensal: z.union([
    z.literal(''),
    z.coerce.number().min(-100, 'O crescimento não pode ser menor que -100%.').max(1000, 'Revise o crescimento informado.'),
  ]),
  evidenciaTracao: z.string().trim()
    .max(500, 'Use no máximo 500 caracteres.'),
})

export function temSinalTracao(values: Record<'receitaMensal' | 'mrr' | 'clientesAtivos' | 'pilotosAtivos', string | number>) {
  return [values.receitaMensal, values.mrr, values.clientesAtivos, values.pilotosAtivos]
    .some((value) => value !== '' && Number(value) > 0)
}

export function criarTracaoInicial(): StartupTractionValues {
  return {
    mesReferencia: mesAtual(),
    receitaMensal: '',
    mrr: '',
    clientesAtivos: '',
    pilotosAtivos: '',
    crescimentoMensal: '',
    evidenciaTracao: '',
  }
}

interface TractionFieldsProps {
  values: StartupTractionValues
  errors: Record<string, string>
  onChange: <Field extends keyof StartupTractionValues>(field: Field, value: StartupTractionValues[Field]) => void
  finalizing?: boolean
}

const indicatorHelp: Partial<Record<keyof StartupTractionValues, string>> = {
  clientesAtivos: 'Clientes que usaram seu produto ou serviço no mês de referência.',
  pilotosAtivos: 'Projetos-piloto ou testes em andamento com potenciais clientes, mesmo sem pagamento.',
}

export function TractionFields({ values, errors, onChange, finalizing = false }: TractionFieldsProps) {
  const evidenceHint = 'startup-traction-evidence-hint'
  const evidenceError = errors.evidenciaTracao ? fieldId('evidenciaTracao') + '-error' : undefined
  const evidenceDescription = finalizing ? [evidenceError, evidenceHint].filter(Boolean).join(' ') : evidenceError ?? evidenceHint
  const metric = (name: keyof StartupTractionValues, label: string, step: string, min = '0', max?: string) => {
    const formato = name === 'crescimentoMensal' ? 'percentual' : step === '1' ? 'inteiro' : 'moeda'
    const example = formato === 'percentual' ? '−5,0' : formato === 'inteiro' ? '0' : '0,00'
    return (
      <TractionField name={name} label={label} error={errors[name]} optional={finalizing} tooltip={finalizing ? indicatorHelp[name] : undefined}>
        <StartupNumberInput id={fieldId(name)} localizado={finalizing} formato={formato} min={min} max={max} step={step}
          aria-invalid={Boolean(errors[name]) || undefined} aria-describedby={errors[name] ? fieldId(name) + '-error' : undefined}
          placeholder={finalizing ? example : undefined} value={values[name]} onValueChange={(value) => onChange(name, value)} />
      </TractionField>
    )
  }

  return (
    <section className="startup-profile-traction" aria-labelledby="traction-section-title">
      <h3 id="traction-section-title" className={finalizing ? 'startup-profile-illustrated-heading' : undefined}>
        {finalizing && <DashboardArtwork src={tractionArtwork} size={36} className="startup-profile-heading-art" />}
        {finalizing ? 'Tração da startup' : 'Tração'}
      </h3>
      {finalizing ? (
        <p><strong>Basta um indicador acima de zero.</strong> Informe clientes, pilotos, receita ou receita recorrente mensal.</p>
      ) : <p>Preencha pelo menos um indicador positivo: clientes, pilotos, receita ou receita recorrente mensal.</p>}
      <div className="profile-grid">
        <TractionField name="mesReferencia" label="Mês de referência" error={errors.mesReferencia}
          tooltip={finalizing ? 'Mês ao qual correspondem os indicadores de tração informados.' : undefined}>
          <input id={fieldId('mesReferencia')} type="month" min={mesReferenciaMinima()} max={mesAtual()} value={values.mesReferencia}
            aria-invalid={Boolean(errors.mesReferencia) || undefined} aria-describedby={errors.mesReferencia ? fieldId('mesReferencia') + '-error' : undefined}
            onChange={(event) => onChange('mesReferencia', event.target.value)} required />
        </TractionField>
        {metric('clientesAtivos', 'Clientes ativos', '1')}
        {metric('pilotosAtivos', 'Pilotos ativos', '1')}
      </div>
      <div className="startup-traction-financial-wrap">
        <details className={`startup-profile-disclosure${finalizing ? ' startup-traction-financial' : ''}`}>
          {finalizing ? (
            <summary>
              <span>Indicadores financeiros <OptionalFieldLabel /></span>
              <small>Receita, receita recorrente e crescimento</small>
              <DashboardArtwork src={financialArtwork} size={22} className="startup-traction-financial-art" />
              <ChevronDown size={17} aria-hidden="true" />
            </summary>
          ) : <summary>Indicadores financeiros <OptionalFieldLabel /></summary>}
          <div className="profile-grid">
            {metric('receitaMensal', 'Receita no mês (R$)', '.01')}
            {metric('mrr', 'Receita recorrente mensal (R$)', '.01')}
            {metric('crescimentoMensal', 'Crescimento no mês (%)', '.1', '-100', '1000')}
          </div>
        </details>
        {finalizing && <InfoTooltip className="startup-traction-financial-tip" label="Indicadores financeiros"
          text="Dados complementares que ajudam investidores a entender o desempenho financeiro da startup." />}
      </div>
      <TractionField name="evidenciaTracao" label="Evidência de tração" error={errors.evidenciaTracao}
        tooltip={finalizing ? 'Descreva um resultado que mostre demanda real pelo produto, como contratos, vendas ou pilotos.' : undefined}>
        <textarea id={fieldId('evidenciaTracao')} maxLength={500} rows={3} value={values.evidenciaTracao}
          placeholder={finalizing ? 'Ex.: Dois clientes contrataram nosso serviço após um piloto de 30 dias.' : 'Ex.: Fechamos dois contratos pagos neste mês.'}
          aria-invalid={Boolean(errors.evidenciaTracao) || undefined} aria-describedby={evidenceDescription}
          onChange={(event) => onChange('evidenciaTracao', event.target.value)} required />
        {finalizing ? (
          <div className="startup-traction-counter">
            <small id={evidenceHint} className="profile-field-hint">Use de 20 a 500 caracteres.</small>
            <small className="profile-field-hint" aria-hidden="true">{values.evidenciaTracao.length}/500</small>
          </div>
        ) : !evidenceError && <small id={evidenceHint} className="profile-field-hint">Mínimo de 20 caracteres.</small>}
      </TractionField>
    </section>
  )
}

const fieldId = (name: string) => 'startup-field-' + name

function TractionField({ name, label, error, tooltip, optional, children }: {
  name: keyof StartupTractionValues
  label: string
  error?: string
  tooltip?: string
  optional?: boolean
  children: ReactNode
}) {
  return (
    <div className="profile-field" data-profile-field={name}>
      {tooltip || optional ? (
        <div className="startup-field-label">
          <label htmlFor={fieldId(name)}>{label} {optional && <OptionalFieldLabel />}</label>
          {tooltip && <InfoTooltip label={label} text={tooltip} />}
        </div>
      ) : <label htmlFor={fieldId(name)}>{label}</label>}
      {children}
      {error && <small className="form-error" id={fieldId(name) + '-error'}>{error}</small>}
    </div>
  )
}
