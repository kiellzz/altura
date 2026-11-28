import { ArrowLeft, ArrowRight, Check, ChevronDown, Eye, LockKeyhole, LogOut } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import businessArtwork from '../assets/startup-onboarding/business.svg'
import identityArtwork from '../assets/startup-onboarding/identity.svg'
import complementsArtwork from '../assets/quick-actions/edit-profile.svg'
import { signOut } from '../auth/authApi'
import type { Usuario } from '../auth/AuthContext'
import { useAuth } from '../auth/useAuth'
import { ApiError } from '../lib/api'
import { traduzirErroApi } from '../lib/apiErrors'
import { carregarPerfilStartup, carregarSegmentos, salvarPerfilStartup, type SegmentoOption } from '../lib/perfilApi'
import { buscarMunicipioPorCoordenadas, type EstadoIdentificacaoLocalizacao } from '../utils/localizacao'
import { carregarRascunho, limparRascunho, salvarRascunho } from '../utils/perfilDraft'
import { businessSchema, complementsSchema, identitySchema, startupFormValues, startupProfileInput, startupSchema, type StartupValues } from '../utils/startupProfileForm'
import { AppLoader } from './AppLoader'
import { Brand } from './Brand'
import { DashboardArtwork } from './DashboardArtwork'
import { DashboardNavMenu } from './DashboardNavMenu'
import { ExcluirPerfilButton } from './ExcluirPerfil'
import { OptionalFieldLabel } from './OptionalFieldLabel'
import { StartupProfileFields, type StartupFieldErrors, type StartupSection } from './StartupProfileFields'
import { StartupProfilePreview } from './StartupProfilePreview'

const steps = [
  { id: 'identity', title: 'Identidade', heading: 'Identidade da startup', description: 'Vamos começar pelas informações básicas da sua empresa.', artwork: identityArtwork },
  { id: 'business', title: 'Negócio', heading: 'Sobre o negócio', description: 'Conte o que sua startup faz e em qual mercado atua.', artwork: businessArtwork },
  { id: 'funding', title: 'Finalização', heading: 'Últimos dados do perfil', description: 'Informe a tração e a rodada de captação para concluir o perfil e acessar seu workspace.', artwork: undefined },
] as const

const sections = [
  { ...steps[0], description: 'Atualize os dados básicos e a imagem da startup.' },
  steps[1],
  { id: 'complements', title: 'Complementos', heading: 'Complementos', description: 'Adicione links e segmentos para ajudar investidores a conhecer sua startup.', artwork: complementsArtwork },
  { id: 'funding', title: 'Tração e captação', heading: 'Tração e captação', description: 'Atualize os indicadores e os dados da sua rodada de captação.', artwork: undefined },
] as const

interface StartupProfilePageProps {
  account: Usuario
  mode: 'create' | 'edit'
  onComplete: () => void
  onBack?: () => void
  onDeleted?: () => void
  notice?: string
}

type StartupProfileDraft = Omit<StartupValues, 'latitude' | 'longitude'>

export function StartupProfilePage({ account, mode, onComplete, onBack, onDeleted, notice }: StartupProfilePageProps) {
  const { refresh } = useAuth()
  const editing = mode === 'edit'
  const readOnly = editing && account.demo
  const draftType = editing ? 'startup-edit' : 'startup-onboarding'
  const userId = account.id
  const [values, setValues] = useState(() => {
    const initial = startupFormValues(account.nome)
    if (editing) return initial
    const draft = carregarRascunho<StartupProfileDraft>(userId, draftType)
    return { ...initial, ...draft, latitude: null, longitude: null, nomeResponsavel: draft?.nomeResponsavel?.trim() || initial.nomeResponsavel }
  })
  const [baseline, setBaseline] = useState<string | null>(null)
  const [segments, setSegments] = useState<SegmentoOption[]>([])
  const [segmentStatus, setSegmentStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [profileStatus, setProfileStatus] = useState<'loading' | 'ready' | 'error'>(editing ? 'loading' : 'ready')
  const [segmentAttempt, setSegmentAttempt] = useState(0)
  const [profileAttempt, setProfileAttempt] = useState(0)
  const [section, setSection] = useState<StartupSection>('identity')
  const [errors, setErrors] = useState<StartupFieldErrors>({})
  const [serverError, setServerError] = useState('')
  const [saving, setSaving] = useState(false)
  const [locationStatus, setLocationStatus] = useState<EstadoIdentificacaoLocalizacao>('idle')
  const [focus, setFocus] = useState<{ field?: string } | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const form = useRef<HTMLFormElement>(null)
  const saved = useRef(false)
  const locationRequest = useRef<AbortController | null>(null)
  const autoCityState = useRef<string | null>(null)
  const currentStep = steps.findIndex(({ id }) => id === section)
  const sectionInfo = (editing ? sections : steps).find(({ id }) => id === section)
  const showingFunding = section === 'funding'
  const hasChanges = baseline !== null && baseline !== JSON.stringify(values)
  const hasComplements = Boolean(values.siteUrl || values.linkedinUrl || values.videoPitchUrl || values.localizacao || values.segmentosSecundarios.length)

  useEffect(() => {
    let alive = true
    void carregarSegmentos().then((items) => {
      if (!alive) return
      setSegments(items)
      setSegmentStatus(items.length ? 'ready' : 'error')
    }).catch(() => { if (alive) setSegmentStatus('error') })
    return () => { alive = false }
  }, [segmentAttempt])

  useEffect(() => {
    if (!editing) return
    let alive = true
    void carregarPerfilStartup(userId).then((profile) => {
      if (!alive) return
      if (!profile) { setProfileStatus('error'); return }
      const data = startupFormValues(account.nome, profile)
      const draft = readOnly ? null : carregarRascunho<StartupProfileDraft>(userId, draftType)
      setBaseline(JSON.stringify(data))
      const restored = { ...data, ...draft }
      const sameLocation = restored.cidade === data.cidade && restored.estado === data.estado
      setValues({ ...restored, latitude: sameLocation ? data.latitude : null, longitude: sameLocation ? data.longitude : null })
      setProfileStatus('ready')
    }).catch(() => { if (alive) setProfileStatus('error') })
    return () => { alive = false }
  }, [account.nome, draftType, editing, profileAttempt, readOnly, userId])

  useEffect(() => {
    if (readOnly || profileStatus !== 'ready' || saved.current) return
    if (editing && !hasChanges) limparRascunho(userId, draftType)
    else {
      const { latitude: _latitude, longitude: _longitude, ...draft } = values
      salvarRascunho(userId, draftType, draft)
    }
  }, [draftType, editing, hasChanges, profileStatus, readOnly, userId, values])

  useEffect(() => () => {
    locationRequest.current?.abort()
    locationRequest.current = null
  }, [])

  useEffect(() => {
    if (!focus) return
    const fields = Array.from(form.current?.querySelectorAll<HTMLElement>('[data-profile-field]') ?? [])
    const invalid = fields.find((field) => field.dataset.profileField === focus.field)
    let disclosure = invalid?.closest('details')
    while (disclosure) {
      disclosure.open = true
      disclosure = disclosure.parentElement?.closest('details') ?? null
    }
    const target = invalid?.querySelector<HTMLElement>('input:not([type=file]), select, textarea')
      ?? invalid?.querySelector('button')
      ?? heading.current
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: invalid ? 'center' : 'nearest' })
  }, [focus, section])

  const cancelLocation = () => {
    locationRequest.current?.abort()
    locationRequest.current = null
    setLocationStatus('idle')
  }

  const change = <Field extends keyof StartupValues,>(field: Field, value: StartupValues[Field]) => {
    if (field === 'cidade' || field === 'estado') {
      cancelLocation()
      const clearAutoCity = field === 'estado' && autoCityState.current !== null && autoCityState.current !== value
      autoCityState.current = null
      setValues((current) => ({
        ...current, [field]: value, ...(clearAutoCity && { cidade: '' }), latitude: null, longitude: null,
      }))
    } else {
      setValues((current) => ({ ...current, [field]: value }))
    }
    setErrors((current) => ({ ...current, [field]: '' }))
    setServerError('')
  }

  const navigateSection = (next: StartupSection, field?: string) => {
    if (next !== 'business' && locationRequest.current) cancelLocation()
    setSection(next)
    setFocus({ field })
  }

  const locate = async () => {
    if (locationRequest.current) return
    if (!navigator.geolocation) { setLocationStatus('error'); return }

    const request = new AbortController()
    locationRequest.current = request
    setLocationStatus('loading')
    let timeout: number | undefined
    const finish = (status: EstadoIdentificacaoLocalizacao) => {
      if (locationRequest.current !== request) return
      locationRequest.current = null
      setLocationStatus(status)
    }

    try {
      const { coords } = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false, timeout: 10000, maximumAge: 300000,
        })
      })
      if (locationRequest.current !== request) return

      timeout = window.setTimeout(() => {
        request.abort()
        finish('error')
      }, 8000)
      const { cidade, estado } = await buscarMunicipioPorCoordenadas(coords.latitude, coords.longitude, request.signal)
      if (locationRequest.current !== request) return
      if (!estado) { finish('error'); return }

      if (cidade) autoCityState.current = estado
      else if (autoCityState.current !== estado) autoCityState.current = null
      setValues((current) => {
        const nextCity = cidade ?? (current.estado && current.estado !== estado ? '' : current.cidade)
        const sameLocation = nextCity === current.cidade && estado === current.estado
        return {
          ...current, cidade: nextCity, estado,
          latitude: sameLocation ? current.latitude : null,
          longitude: sameLocation ? current.longitude : null,
        }
      })
      setErrors((current) => ({ ...current, estado: '', ...(cidade && { cidade: '' }) }))
      setServerError('')
      finish(cidade ? 'success' : 'partial')
    } catch {
      finish('error')
    } finally {
      window.clearTimeout(timeout)
    }
  }

  const validate = (issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>) => {
    const next: StartupFieldErrors = {}
    issues.forEach(({ path, message }) => { const field = String(path.at(-1)); next[field] ??= message })
    setErrors(next)
    const first = Object.keys(next)[0]
    if (first) navigateSection(sectionForField(first, editing), first)
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (saving || readOnly || profileStatus !== 'ready') return
    if (!editing && section !== 'funding') {
      const parsed = section === 'identity' ? identitySchema.safeParse(values) : businessSchema.and(complementsSchema).safeParse(values)
      if (!parsed.success) { validate(parsed.error.issues); return }
      setErrors({})
      navigateSection(steps[currentStep + 1].id)
      return
    }

    const parsed = startupSchema.safeParse(values)
    if (!parsed.success) { validate(parsed.error.issues); return }

    if (locationRequest.current) cancelLocation()
    setSaving(true)
    setServerError('')
    try {
      await salvarPerfilStartup(startupProfileInput(userId, values, parsed.data))
      saved.current = true
      limparRascunho(userId, draftType)
      await refresh()
      onComplete()
    } catch (error) {
      const fields = error instanceof ApiError
        ? Object.entries(error.fields ?? {}).filter(([path]) => Object.hasOwn(values, path.split('.').at(-1) ?? ''))
        : []
      if (fields.length) validate(fields.map(([path, message]) => ({ path: path.split('.'), message })))
      else setServerError(traduzirErroApi(error))
    } finally {
      setSaving(false)
    }
  }

  if (profileStatus === 'loading') return <AppLoader message="Carregando perfil da startup…" />

  const fields = { values, errors, segments, onChange: change, onLocation: locate, locationStatus, readOnly: readOnly || saving }

  return (
    <main id="conteudo" className="startup-profile-shell">
      <div className="startup-profile-container">
        <header className="startup-profile-top">
          <div className="auth-brand-nav">{editing && <DashboardNavMenu />}<Brand /></div>
          <button type="button" className="startup-profile-link" onClick={editing ? onBack : () => void signOut()}>
            {editing ? <ArrowLeft size={17} aria-hidden="true" /> : <LogOut size={17} aria-hidden="true" />}
            {editing ? 'Voltar ao painel' : 'Sair'}
          </button>
        </header>
        <h1>{editing ? readOnly ? 'Perfil da startup' : 'Editar perfil da startup' : 'Crie o perfil da startup'}</h1>
        {notice && <p className="startup-profile-notice" role="status">{notice}</p>}
        {readOnly && <p className="startup-profile-notice"><LockKeyhole size={16} aria-hidden="true" />Conta demo · Somente leitura</p>}

        {profileStatus === 'error' ? (
          <div className="startup-profile-notice" role="alert">
            Não foi possível carregar o perfil. <button className="startup-profile-link" type="button" onClick={() => { setProfileStatus('loading'); setProfileAttempt((attempt) => attempt + 1) }}>Tentar novamente</button>
          </div>
        ) : <>
          {editing ? (
            <nav className="startup-profile-sections" aria-label="Seções do perfil">
              {sections.map(({ id, title }) => <button key={id} type="button" aria-current={id === section ? 'true' : undefined} disabled={saving} onClick={() => navigateSection(id)}>{title}</button>)}
            </nav>
          ) : (
            <ol className="startup-profile-steps" aria-label="Etapas do cadastro">
              {steps.map(({ id, title }, index) => {
                const completed = index < currentStep
                return (
                  <li key={id} aria-current={id === section ? 'step' : undefined} data-complete={completed || undefined}>
                    <span className="startup-step-marker" aria-hidden="true">
                      <span className="startup-step-number">{index + 1}</span>
                      <Check className="startup-step-check" size={14} strokeWidth={2.5} />
                    </span>
                    <span>{title}{completed && <span className="sr-only">, concluída</span>}</span>
                  </li>
                )
              })}
            </ol>
          )}

          <form className={`startup-profile-form${showingFunding ? ' startup-profile-form--final' : ''}`} ref={form} noValidate onSubmit={submit} aria-busy={saving}>
            <h2 ref={heading} tabIndex={-1} className={sectionInfo?.artwork ? 'startup-profile-illustrated-heading' : undefined}>
              {sectionInfo?.artwork && <DashboardArtwork src={sectionInfo.artwork} size={36} className="startup-profile-heading-art" />}
              {sectionInfo?.heading}
            </h2>
            {sectionInfo && <p className="startup-profile-intro">{sectionInfo.description}</p>}
            {!editing && section !== 'funding' && <p className="startup-profile-note">Campos obrigatórios, exceto onde indicado.</p>}
            {(section === 'business' || section === 'complements') && segmentStatus !== 'ready' &&
              <p className="startup-profile-notice" role={segmentStatus === 'error' ? 'alert' : 'status'}>
                {segmentStatus === 'loading' ? 'Carregando segmentos…' : <>Não foi possível carregar os segmentos. <button className="startup-profile-link" type="button" onClick={() => { setSegmentStatus('loading'); setSegmentAttempt((attempt) => attempt + 1) }}>Tentar novamente</button></>}
              </p>}
            <fieldset className="startup-profile-fields" disabled={readOnly || saving}>
              <StartupProfileFields section={section} onboarding={!editing} finalizing={showingFunding} {...fields} />
              {!editing && section === 'business' && hasComplements && (
                <details className="startup-profile-disclosure">
                  <summary>Complementos do rascunho <OptionalFieldLabel /></summary>
                  <StartupProfileFields section="complements" {...fields} />
                </details>
              )}
            </fieldset>

            {!readOnly && (
              <footer className="startup-profile-footer">
                {serverError && <p className="form-error" role="alert">{serverError}</p>}
                <div className="startup-profile-footer-actions">
                  {editing
                    ? <span className="startup-profile-status" data-dirty={hasChanges} role="status">{hasChanges ? 'Alterações não salvas' : 'Perfil atualizado'}</span>
                    : currentStep > 0 && <button type="button" className="startup-profile-link" disabled={saving} onClick={() => navigateSection(steps[currentStep - 1].id)}><ArrowLeft size={16} aria-hidden="true" />Voltar</button>}
                  <button className="button button-navy button-compact" type="submit" disabled={saving || (section === 'business' && segmentStatus !== 'ready' && !editing)}>
                    {saving ? 'Salvando…' : editing ? 'Salvar alterações' : showingFunding ? 'Criar perfil' : 'Continuar'}
                    {!saving && !editing && <ArrowRight size={17} aria-hidden="true" />}
                  </button>
                </div>
              </footer>
            )}
          </form>

          {editing && (
            <details className="startup-profile-disclosure startup-profile-preview-disclosure">
              <summary><Eye size={17} aria-hidden="true" /><span>Prévia do perfil</span><ChevronDown size={16} aria-hidden="true" /></summary>
              <div className="startup-profile-preview-content">
                <StartupProfilePreview {...values} segmentoNome={segments.find(({ id }) => id === values.segmentoId)?.nome ?? ''} />
              </div>
            </details>
          )}
          {editing && !readOnly && onDeleted && (
            <section className="startup-profile-risk" aria-labelledby="startup-profile-risk-title">
              <h2 id="startup-profile-risk-title">Zona de risco</h2>
              <ExcluirPerfilButton className="button button-outline button-compact startup-profile-delete" onExcluido={onDeleted} />
            </section>
          )}
        </>}
      </div>
    </main>
  )
}

function sectionForField(field: string, editing: boolean): StartupSection {
  if (field in identitySchema.shape || field === 'imagemPerfil') return 'identity'
  if (field in businessSchema.shape) return 'business'
  if (field in complementsSchema.shape) return editing ? 'complements' : 'business'
  return 'funding'
}
