import { Check, ChevronDown, Globe, Info, Layers3, LoaderCircle, LocateFixed, MapPin } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import fundingArtwork from '../assets/startup-finalization/funding.svg'
import { estadosBrasil, nomesEstadosBrasil } from '../data/perfil'
import type { SegmentoOption } from '../lib/perfilApi'
import { mesAtual } from '../utils/datas'
import { mascararCnpj } from '../utils/documentos'
import type { EstadoIdentificacaoLocalizacao } from '../utils/localizacao'
import type { StartupValues } from '../utils/startupProfileForm'
import { DashboardArtwork } from './DashboardArtwork'
import { InfoTooltip } from './InfoTooltip'
import { OptionalFieldLabel } from './OptionalFieldLabel'
import { ProfileImageField } from './ProfileImageField'
import { StartupNumberInput } from './StartupNumberInput'
import { TractionFields } from './TractionFields'

export type StartupSection = 'identity' | 'business' | 'funding' | 'complements'
export type StartupFieldErrors = Record<string, string>

interface StartupProfileFieldsProps {
  section: StartupSection
  values: StartupValues
  errors: StartupFieldErrors
  segments: SegmentoOption[]
  onChange: <Field extends keyof StartupValues>(field: Field, value: StartupValues[Field]) => void
  onLocation: () => void
  locationStatus: EstadoIdentificacaoLocalizacao
  readOnly: boolean
  onboarding?: boolean
  finalizing?: boolean
}

const inputId = (name: string) => `startup-field-${name}`
const locationMessages: Record<EstadoIdentificacaoLocalizacao, string> = {
  idle: '',
  loading: 'Identificando localização...',
  success: 'Localização identificada',
  partial: 'Estado identificado. Informe sua cidade.',
  error: 'Não foi possível identificar sua localização. Preencha os campos manualmente.',
}

function Field({ name, label, error, optional, help, tooltip, labelIcon, children }: {
  name: string
  label: string
  error?: string
  optional?: boolean
  help?: string
  tooltip?: string
  labelIcon?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="profile-field" data-profile-field={name}>
      <div className="startup-field-label">
        {labelIcon}
        <label htmlFor={inputId(name)}>{label} {optional && <OptionalFieldLabel />}</label>
        {tooltip && <InfoTooltip label={label} text={tooltip} />}
        {help && <details className="startup-field-help">
          <summary aria-label={`Sobre ${label}`}><Info size={15} aria-hidden="true" /></summary>
          <small>{help}</small>
        </details>}
      </div>
      {children}
      {error && <small id={`${inputId(name)}-error`} className="form-error">{error}</small>}
    </div>
  )
}

export function StartupProfileFields({
  section, values, errors, segments, onChange, onLocation, locationStatus, readOnly, onboarding = false, finalizing = false,
}: StartupProfileFieldsProps) {
  const bind = (name: keyof StartupValues) => ({
    id: inputId(name),
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `${inputId(name)}-error` : undefined,
  })

  if (section === 'identity') return (
    <>
      <div className="profile-grid">
        <Field name="nomeStartup" label="Nome da startup" error={errors.nomeStartup}>
          <input {...bind('nomeStartup')} autoComplete="organization" maxLength={100} value={values.nomeStartup} onChange={(e) => onChange('nomeStartup', e.target.value)} required />
        </Field>
        <Field name="cnpj" label="CNPJ" error={errors.cnpj}
          tooltip={onboarding ? 'Informe o CNPJ da startup. O formulário aplica a pontuação automaticamente.' : undefined}>
          <input {...bind('cnpj')} inputMode="numeric" placeholder="00.000.000/0000-00" value={values.cnpj} onChange={(e) => onChange('cnpj', mascararCnpj(e.target.value))} required />
        </Field>
        <Field name="nomeResponsavel" label="Nome do responsável" error={errors.nomeResponsavel}
          tooltip={onboarding ? 'Preenchemos este campo com o nome da sua conta. Confira se é o de quem responde pelo perfil da startup.' : undefined}>
          <input {...bind('nomeResponsavel')} autoComplete="name" maxLength={100} value={values.nomeResponsavel} onChange={(e) => onChange('nomeResponsavel', e.target.value)} required />
        </Field>
        <Field name="dataFundacao" label="Mês e ano de fundação" error={errors.dataFundacao}
          tooltip={onboarding ? 'Informe quando a startup foi fundada. Basta indicar o mês e o ano.' : undefined}>
          <input {...bind('dataFundacao')} type="month" max={mesAtual()} value={values.dataFundacao} onChange={(e) => onChange('dataFundacao', e.target.value)} required />
        </Field>
      </div>
      <div data-profile-field="imagemPerfil">
        <ProfileImageField tipo="startup" value={values.imagemPerfil} onChange={(value) => onChange('imagemPerfil', value)} compact readOnly={readOnly} />
        {errors.imagemPerfil && <small className="form-error">{errors.imagemPerfil}</small>}
      </div>
    </>
  )

  if (section === 'business') return (
    <>
      <Field name="segmentoId" label="Segmento principal" error={errors.segmentoId}
        tooltip={onboarding ? 'Escolha o setor que melhor representa a principal atividade da startup.' : undefined}>
        <SegmentSearch segments={segments} value={values.segmentoId} onChange={(value) => onChange('segmentoId', value)} invalid={Boolean(errors.segmentoId)} readOnly={readOnly} />
      </Field>
      <Field name="descricao" label="O que sua startup faz?" error={errors.descricao}>
        <textarea {...bind('descricao')} placeholder="Descreva o problema, para quem e como sua startup o resolve." maxLength={500} rows={3} value={values.descricao} onChange={(e) => onChange('descricao', e.target.value)} required />
      </Field>
      <section className="startup-location" aria-labelledby="startup-location-title">
        <header className="startup-location-heading">
          <h3 id="startup-location-title"><MapPin size={17} aria-hidden="true" /> Localização da startup</h3>
          <p>Informe onde sua startup está sediada.</p>
        </header>
        <div className="profile-grid">
          <Field name="cidade" label="Cidade" error={errors.cidade}>
            <input {...bind('cidade')} autoComplete="address-level2" maxLength={100} value={values.cidade} onChange={(e) => onChange('cidade', e.target.value)} required />
          </Field>
          <Field name="estado" label="Estado" error={errors.estado}>
            <select {...bind('estado')} autoComplete="address-level1" value={values.estado} onChange={(e) => onChange('estado', e.target.value)} required>
              <option value="">Selecione</option>
              {estadosBrasil.map((state) => <option key={state} value={state}>{nomesEstadosBrasil[state]} ({state})</option>)}
            </select>
          </Field>
        </div>
        {!readOnly && <div className="startup-location-actions">
          <button className="button button-outline button-compact startup-location-button" type="button" onClick={onLocation} disabled={locationStatus === 'loading'}>
            {locationStatus === 'loading' ? <LoaderCircle className="feed-spin" size={16} aria-hidden="true" /> : <LocateFixed size={16} aria-hidden="true" />}
            {locationStatus === 'loading' ? locationMessages.loading : 'Usar minha localização'}
          </button>
          <small className="startup-location-feedback" data-status={locationStatus} role="status">
            {locationStatus === 'success' && <Check size={15} aria-hidden="true" />}
            {locationMessages[locationStatus]}
          </small>
        </div>}
      </section>
    </>
  )

  if (section === 'complements') return (
    <div className="startup-complements">
      <section className="startup-complements-group" aria-labelledby="startup-links-title">
        <h3 id="startup-links-title" className="startup-complements-heading"><Globe size={17} aria-hidden="true" />Presença digital</h3>
        <div className="profile-grid startup-complements-links">
          {([
            ['siteUrl', 'Site', 'https://sua-startup.com'],
            ['linkedinUrl', 'LinkedIn', 'https://www.linkedin.com/company/...'],
            ['videoPitchUrl', 'Pitch no YouTube', 'https://www.youtube.com/watch?v=...'],
          ] as const).map(([name, label, placeholder]) => (
            <Field key={name} name={name} label={label} error={errors[name]} optional>
              <input {...bind(name)} type="url" maxLength={500} placeholder={placeholder} value={values[name]} onChange={(e) => onChange(name, e.target.value)} />
            </Field>
          ))}
        </div>
      </section>
      {(values.localizacao || errors.localizacao) && (
        <div className="startup-complements-group">
          <Field name="localizacao" label="Complemento da localização" error={errors.localizacao} optional labelIcon={<MapPin size={16} aria-hidden="true" />}>
            <input {...bind('localizacao')} maxLength={120} value={values.localizacao} onChange={(e) => onChange('localizacao', e.target.value)} />
          </Field>
        </div>
      )}
      <fieldset className="segment-selector startup-complements-group startup-complements-segments" data-profile-field="segmentosSecundarios">
        <legend><Layers3 size={16} aria-hidden="true" />Segmentos secundários <OptionalFieldLabel /></legend>
        <p>Selecione outros mercados em que sua startup atua.</p>
        <div>
          {segments.filter(({ id }) => id !== values.segmentoId).map(({ id, nome }) => {
            const selected = values.segmentosSecundarios.includes(id)
            return <button key={id} type="button" className={selected ? 'is-selected' : ''} aria-pressed={selected}
              onClick={() => onChange('segmentosSecundarios', selected ? values.segmentosSecundarios.filter((item) => item !== id) : [...values.segmentosSecundarios, id])}>
              {nome}
            </button>
          })}
        </div>
        {errors.segmentosSecundarios && <small className="form-error">{errors.segmentosSecundarios}</small>}
      </fieldset>
    </div>
  )

  return (
    <>
      <TractionFields values={values} errors={errors} onChange={onChange} finalizing={finalizing} />
      <section className="startup-profile-round" aria-labelledby="startup-round-heading">
        <h3 id="startup-round-heading" className={finalizing ? 'startup-profile-illustrated-heading' : undefined}>
          {finalizing && <DashboardArtwork src={fundingArtwork} size={36} className="startup-profile-heading-art" />}
          Rodada de captação
        </h3>
        {finalizing && <p className="startup-profile-round-note">Meta, equity e status são obrigatórios.</p>}
        <div className="profile-grid">
          <Field name="valorAlvo" label="Meta de captação (R$)" error={errors.valorAlvo}
            tooltip={finalizing ? 'Valor total que você pretende captar nesta rodada, incluindo o que já recebeu.' : undefined}>
            <StartupNumberInput {...bind('valorAlvo')} localizado={finalizing} formato="moeda" min=".01" step=".01"
              placeholder={finalizing ? '500.000,00' : undefined} value={values.valorAlvo} onValueChange={(value) => onChange('valorAlvo', value)} required />
          </Field>
          <Field name="percentualEquityOferecido" label={finalizing ? 'Equity (%)' : 'Equity oferecido (%)'} error={errors.percentualEquityOferecido}
            tooltip={finalizing ? 'Percentual de participação na empresa que você oferece aos investidores em troca do investimento total da rodada.' : undefined}
            help={!finalizing ? 'Percentual de participação na empresa oferecido aos investidores da rodada.' : undefined}>
            <StartupNumberInput {...bind('percentualEquityOferecido')} localizado={finalizing} formato="percentual" min=".1" max="49.9" step=".1"
              placeholder={finalizing ? '10,0' : undefined} value={values.percentualEquityOferecido} onValueChange={(value) => onChange('percentualEquityOferecido', value)} required />
          </Field>
          <Field name="status" label="Status da rodada" error={errors.status}
            tooltip={finalizing ? 'Indique se a rodada ainda está aberta à captação ou se já foi encerrada.' : undefined}>
            <select {...bind('status')} value={values.status} onChange={(e) => onChange('status', e.target.value)} required>
              <option value="">Selecione</option>
              <option value="aberta">Rodada aberta</option>
              <option value="encerrada">Rodada encerrada</option>
            </select>
          </Field>
          <Field name="valorCaptado" label="Valor já captado (R$)" error={errors.valorCaptado}
            tooltip={finalizing ? 'Total que você já captou nesta rodada, incluindo investimentos recebidos fora da Altura.' : undefined} optional>
            <StartupNumberInput {...bind('valorCaptado')} localizado={finalizing} formato="moeda" min="0" step=".01"
              placeholder={finalizing ? '0,00' : '0'} value={values.valorCaptado} onValueChange={(value) => onChange('valorCaptado', value)} />
          </Field>
          <Field name="dataFim" label="Encerramento previsto" error={errors.dataFim} optional>
            <input {...bind('dataFim')} type="date" value={values.dataFim} onChange={(e) => onChange('dataFim', e.target.value)} />
          </Field>
        </div>
      </section>
    </>
  )
}

function SegmentSearch({ segments, value, onChange, invalid, readOnly }: {
  segments: SegmentoOption[]
  value: number
  onChange: (value: number) => void
  invalid: boolean
  readOnly: boolean
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState<string | null>(null)
  const [active, setActive] = useState(-1)
  const selected = segments.find((item) => item.id === value)
  const normalize = (label: string) => label.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
  const search = normalize(query?.trim() ?? '')
  const results = segments.filter(({ nome }) => normalize(nome).includes(search))
  const listId = 'startup-segment-options'
  const choose = (id: number) => {
    onChange(id)
    setOpen(false)
  }

  return (
    <div className="startup-segment-search">
      <input
        id={inputId('segmentoId')}
        type="text"
        role="combobox"
        autoComplete="off"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-required="true"
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? `${inputId('segmentoId')}-error` : undefined}
        aria-activedescendant={open && results[active] ? `${listId}-${results[active].id}` : undefined}
        placeholder={segments.length ? 'Busque ou selecione um segmento' : 'Segmentos indisponíveis'}
        value={(open ? query : null) ?? selected?.nome ?? ''}
        readOnly={readOnly}
        onFocus={(event) => {
          if (readOnly) return
          setQuery(null)
          setActive(-1)
          setOpen(true)
          event.currentTarget.select()
        }}
        onClick={() => { if (!open && !readOnly) { setQuery(null); setActive(-1); setOpen(true) } }}
        onBlur={() => setOpen(false)}
        onChange={(event) => { setQuery(event.target.value); setActive(0); setOpen(true) }}
        onKeyDown={(event) => {
          if (readOnly || event.nativeEvent.isComposing) return
          if (event.key === 'Escape' && open) {
            event.preventDefault()
            setOpen(false)
          } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            if (!open) { setQuery(null); setOpen(true); setActive(0); return }
            if (!results.length) return
            const next = event.key === 'ArrowDown' ? Math.min(active + 1, results.length - 1) : Math.max(active - 1, 0)
            setActive(next)
            document.getElementById(`${listId}-${results[next].id}`)?.scrollIntoView({ block: 'nearest' })
          } else if (event.key === 'Enter' && open) {
            event.preventDefault()
            if (results[active]) choose(results[active].id)
          }
        }}
      />
      <ChevronDown size={16} aria-hidden="true" />
      <ul id={listId} role="listbox" aria-label="Segmentos disponíveis" hidden={!open}>
        {results.map(({ id, nome }, index) => (
          <li key={id} id={`${listId}-${id}`} role="option" aria-selected={id === value} className={index === active ? 'is-highlighted' : undefined}
            onMouseDown={(event) => event.preventDefault()} onClick={() => choose(id)}>{nome}</li>
        ))}
        {!results.length && <li role="presentation">Nenhum segmento encontrado.</li>}
      </ul>
    </div>
  )
}
