import { ArrowLeft, ArrowRight, LocateFixed, LogOut, MapPin } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { z } from 'zod'
import { signOut } from '../auth/authApi'
import { useAuth } from '../auth/useAuth'
import { tiposInvestidor } from '../data/perfil'
import { estadosBrasil } from '../data/perfil'
import {
  carregarPerfilInvestidor,
  carregarSegmentos,
  salvarPerfilInvestidor,
  type SegmentoOption,
} from '../lib/perfilApi'
import { traduzirErroApi } from '../lib/apiErrors'
import { mascararCpf, somenteDigitos, validarCpf } from '../utils/documentos'
import { validarUrlLinkedin } from '../utils/videos'
import { carregarRascunho, limparRascunho, salvarRascunho } from '../utils/perfilDraft'
import { buscarLocalizacaoPorCoordenadas } from '../utils/localizacao'
import { Brand } from './Brand'
import { DashboardNavMenu } from './DashboardNavMenu'
import { useErrorToast } from './ToastProvider'
import { ThemeToggle } from './ThemeToggle'
import { RangeSlider } from './RangeSlider'
import { InvestorProfilePreview } from './InvestorProfilePreview'
import { ProfileImageField } from './ProfileImageField'
import { SegmentIcon } from './SegmentIcon'
import { StartupProfilePage } from './StartupProfilePage'
import linkedinLogo from '../assets/svg/linkedin-svgrepo-com.svg'
import { AppLoader } from './AppLoader'

interface EditProfilePageProps {
  onCancel: () => void
  onSave: () => void
  onDeleted: () => void
}

const investidorSchema = z.object({
  nome: z.string().trim().min(2, 'Informe seu nome.'),
  cpf: z.string().refine(validarCpf, 'Informe um CPF válido.'),
  tipo: z.enum(tiposInvestidor, { message: 'Escolha o tipo de investidor.' }),
  biografia: z.string().trim().min(10, 'Escreva uma biografia curta.').max(500, 'Use no máximo 500 caracteres.'),
  segmentos: z.array(z.number()).min(1, 'Escolha pelo menos um segmento.'),
  linkedinUrl: z.string().trim().refine((value) => value === '' || validarUrlLinkedin(value), 'Informe uma URL válida do LinkedIn.'),
  localizacao: z.string().trim().max(120, 'Use no máximo 120 caracteres.'),
  cidade: z.string().trim().min(2, 'Informe a cidade.').max(100, 'Use no máximo 100 caracteres.'),
  estado: z.enum(estadosBrasil, { message: 'Selecione o estado.' }),
  ticketMin: z.number().min(0, 'O ticket mínimo não pode ser negativo.'),
  ticketMax: z.number().positive('Informe um ticket máximo.'),
}).refine((data) => data.ticketMin <= data.ticketMax, { path: ['ticketMax'], message: 'O ticket máximo deve ser maior ou igual ao mínimo.' })

interface InvestidorValues {
  nome: string
  cpf: string
  tipo: string
  biografia: string
  segmentos: number[]
  linkedinUrl: string
  localizacao: string
  cidade: string
  estado: string
  latitude: number | null
  longitude: number | null
  imagemPerfil: string
  ticketMin: number
  ticketMax: number
}

type InvestidorField = keyof InvestidorValues

const investidorInitial: InvestidorValues = {
  nome: '',
  cpf: '',
  tipo: 'Investidor-anjo',
  biografia: '',
  segmentos: [],
  linkedinUrl: '',
  localizacao: '',
  cidade: '',
  estado: '',
  latitude: null,
  longitude: null,
  imagemPerfil: '',
  ticketMin: 0,
  ticketMax: 10000000,
}

export function EditProfilePage(props: EditProfilePageProps) {
  const { usuario } = useAuth()
  return usuario?.tipo === 'startup'
    ? <StartupProfilePage key={usuario.id} account={usuario} mode="edit" onComplete={props.onSave} onBack={props.onCancel} onDeleted={props.onDeleted} />
    : <InvestorEditProfilePage {...props} />
}

function InvestorEditProfilePage({ onCancel, onSave }: EditProfilePageProps) {
  const { usuario, user, refresh } = useAuth()
  const [segmentos, setSegmentos] = useState<SegmentoOption[]>([])
  const [investidorValues, setInvestidorValues] = useState<InvestidorValues>(investidorInitial)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingData, setLoadingData] = useState(true)
  const [locationMessage, setLocationMessage] = useState('')
  const draftReady = useRef(false)

  useEffect(() => {
    let active = true
    void Promise.all([carregarSegmentos(), loadProfileData()])
      .then(([items]) => {
        if (active) setSegmentos(items)
      })
      .catch((error) => {
        console.error('Error loading data:', error)
        if (active) setServerError('Não foi possível carregar os dados. Tente novamente.')
      })
      .finally(() => {
        if (active) setLoadingData(false)
      })
    return () => {
      active = false
    }
  }, [usuario, user])

  useEffect(() => {
    if (loadingData || !user || !usuario || usuario.demo) return
    const investorDraft = carregarRascunho<InvestidorValues>(user.id, 'investidor-edit')
    if (investorDraft) setInvestidorValues((current) => ({ ...current, ...investorDraft }))
    draftReady.current = true
  }, [loadingData, user, usuario])

  useEffect(() => {
    if (!draftReady.current || loadingData || !user || !usuario || usuario.demo) return
    salvarRascunho(user.id, 'investidor-edit', investidorValues)
  }, [loadingData, user, usuario, investidorValues])

  const loadProfileData = async () => {
    if (!usuario || !user) return

    try {
      const data = await carregarPerfilInvestidor(user.id)
      if (data) {
        setInvestidorValues({
          nome: data.nome,
          cpf: mascararCpf(data.cpf),
          tipo: data.tipo,
          biografia: data.biografia,
          segmentos: data.segmentos,
          linkedinUrl: data.linkedinUrl ?? '',
          localizacao: data.localizacao ?? '',
          cidade: data.cidade ?? '',
          estado: data.estado ?? '',
          latitude: data.latitude,
          longitude: data.longitude,
          imagemPerfil: data.imagemPerfil ?? '',
          ticketMin: data.ticketMin,
          ticketMax: data.ticketMax,
        })
      }
    } catch (error) {
      console.error('Error loading profile:', error)
      setServerError('Não foi possível carregar seu perfil. Tente novamente.')
    }
  }

  const title = 'Editar perfil de investidor.'

  const selectedSegmentNames = useMemo(
    () => segmentos.filter((segmento) => investidorValues.segmentos.includes(segmento.id)).map((segmento) => segmento.nome),
    [segmentos, investidorValues.segmentos],
  )

  if (!usuario || !user) {
    return (
      <main id="conteudo" className="auth-shell">
        <section className="auth-panel">
          <div className="auth-card">
            <Brand />
            <h1>Perfil base não encontrado.</h1>
            <p>Saia e faça um novo cadastro.</p>
            <button className="button button-outline" type="button" onClick={() => void signOut()}>
              <LogOut size={18} aria-hidden="true" />
              Sair
            </button>
          </div>
        </section>
      </main>
    )
  }

  if (loadingData) {
    return <AppLoader message="Carregando dados do perfil..." />
  }

  const setInvestidorField = (field: InvestidorField, value: InvestidorValues[InvestidorField]) => {
    setInvestidorValues((current) => ({ ...current, [field]: value }))
    setFieldErrors((current) => ({ ...current, [field]: '' }))
    setServerError('')
  }

  const usarMinhaLocalizacao = () => {
    if (!navigator.geolocation) {
      setLocationMessage('Seu navegador não oferece localização automática.')
      return
    }
    setLocationMessage('Solicitando permissão...')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setInvestidorValues((current) => ({ ...current, latitude: coords.latitude, longitude: coords.longitude }))
        void buscarLocalizacaoPorCoordenadas(coords.latitude, coords.longitude)
          .then((localizacao) => {
            if (localizacao.cidade) setInvestidorField('cidade', localizacao.cidade)
            if (localizacao.estado) setInvestidorField('estado', localizacao.estado)
            setLocationMessage(localizacao.cidade || localizacao.estado ? 'Cidade e estado identificados. Confirme os dados.' : 'Coordenadas capturadas. Informe a cidade e o estado.')
          })
          .catch(() => setLocationMessage('Coordenadas capturadas. Informe a cidade e o estado.'))
      },
      () => setLocationMessage('Não foi possível obter sua localização. Você pode informar a região manualmente.'),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    )
  }

  const applyErrors = (error: z.ZodError) => {
    const next: Record<string, string> = {}
    error.issues.forEach((issue) => {
      const field = String(issue.path[0])
      if (!next[field]) next[field] = issue.message
    })
    setFieldErrors(next)
  }

  const handleInvestidorSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (usuario.demo) return
    const parsed = investidorSchema.safeParse(investidorValues)
    if (!parsed.success) {
      applyErrors(parsed.error)
      return
    }

    setLoading(true)
    setServerError('')
    try {
      await salvarPerfilInvestidor({
        usuarioId: user.id,
        nome: parsed.data.nome.trim(),
        cpf: somenteDigitos(parsed.data.cpf),
        tipo: parsed.data.tipo,
        biografia: parsed.data.biografia.trim(),
        segmentos: parsed.data.segmentos,
        linkedinUrl: parsed.data.linkedinUrl.trim() || null,
        localizacao: parsed.data.localizacao.trim() || null,
        cidade: parsed.data.cidade.trim(),
        estado: parsed.data.estado,
        latitude: investidorValues.latitude,
        longitude: investidorValues.longitude,
        imagemPerfil: investidorValues.imagemPerfil || null,
        ticketMin: parsed.data.ticketMin,
        ticketMax: parsed.data.ticketMax,
      })
      await refresh()
      limparRascunho(user.id, 'investidor-edit')
      onSave()
    } catch (error) {
      setServerError(traduzirErroApi(error))
    } finally {
      setLoading(false)
    }
  }

  return (
    <main id="conteudo" className="auth-shell">
      <section className="auth-panel" aria-labelledby="edit-profile-title">
        <div className="auth-card">
          <div className="auth-top">
            <div className="auth-brand-nav"><DashboardNavMenu /><Brand /></div>
            <div className="onboarding-actions">
              <ThemeToggle />
              <button className="button button-ghost button-compact" type="button" onClick={onCancel}>
                <ArrowLeft size={17} aria-hidden="true" />
                Voltar
              </button>
              <button className="button button-ghost button-compact" type="button" onClick={() => void signOut()}>
                <LogOut size={17} aria-hidden="true" />
                Sair
              </button>
            </div>
          </div>
          <p className="kicker">Editar perfil</p>
          <h1 id="edit-profile-title">{title}</h1>
          <p className="auth-description">
            {usuario.demo
              ? 'Conta de demonstração: os dados do perfil estão disponíveis somente para visualização.'
              : 'Atualize suas informações abaixo.'}
          </p>

            <form className="profile-form" onSubmit={handleInvestidorSubmit} noValidate>
              <fieldset className="demo-readonly-fields" disabled={usuario.demo}>
              <Field label="Nome" error={fieldErrors.nome}>
                <input value={investidorValues.nome} onChange={(event) => setInvestidorField('nome', event.target.value)} />
              </Field>
              <ProfileImageField tipo="investidor" value={investidorValues.imagemPerfil} onChange={(value) => setInvestidorField('imagemPerfil', value)} />
              <Field label="CPF" error={fieldErrors.cpf}>
                <input inputMode="numeric" value={investidorValues.cpf} onChange={(event) => setInvestidorField('cpf', mascararCpf(event.target.value))} />
              </Field>
              <Field label="Tipo de investidor" error={fieldErrors.tipo}>
                <select value={investidorValues.tipo} onChange={(event) => setInvestidorField('tipo', event.target.value)}>
                  {tiposInvestidor.map((tipo) => <option key={tipo} value={tipo}>{tipo}</option>)}
                </select>
              </Field>
              <Field label="Biografia" error={fieldErrors.biografia}>
                <textarea maxLength={500} rows={5} placeholder="Ex.: Investidor com experiência em [área], interessado em apoiar negócios de [segmentos] com [capital, mentoria ou conexões]." value={investidorValues.biografia} onChange={(event) => setInvestidorField('biografia', event.target.value)} />
              </Field>
              <Field label={<><span>LinkedIn</span> <span className="optional-label">(opcional)</span></>} error={fieldErrors.linkedinUrl}>
                <div className="profile-field-with-icon"><img className="linkedin-field-icon" src={linkedinLogo} alt="" /><input type="url" placeholder="https://www.linkedin.com/in/..." value={investidorValues.linkedinUrl} onChange={(event) => setInvestidorField('linkedinUrl', event.target.value)} /></div>
              </Field>
              <div className="profile-grid">
                <Field label="Cidade" error={fieldErrors.cidade}>
                  <div className="profile-field-with-icon"><MapPin size={17} aria-hidden="true" /><input placeholder="Cidade" value={investidorValues.cidade} onChange={(event) => setInvestidorField('cidade', event.target.value)} /></div>
                </Field>
                <Field label="Estado" error={fieldErrors.estado}>
                  <select value={investidorValues.estado} onChange={(event) => setInvestidorField('estado', event.target.value)}>
                    <option value="">Selecione</option>
                    {estadosBrasil.map((estado) => <option key={estado} value={estado}>{estado}</option>)}
                  </select>
                </Field>
              </div>
              <div className="location-actions">
                <button className="button button-outline button-compact" type="button" onClick={usarMinhaLocalizacao}><LocateFixed size={16} aria-hidden="true" />Usar minha localização</button>
                {locationMessage && <small>{locationMessage}</small>}
              </div>
              <fieldset className="segment-selector">
                <legend>Segmentos de interesse</legend>
                <div>
                  {segmentos.map((segmento) => {
                    const selected = investidorValues.segmentos.includes(segmento.id)
                    return (
                      <button
                        className={selected ? 'is-selected' : ''}
                        key={segmento.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          const next = selected
                            ? investidorValues.segmentos.filter((id) => id !== segmento.id)
                            : [...investidorValues.segmentos, segmento.id]
                          setInvestidorField('segmentos', next)
                        }}
                      >
                        <SegmentIcon nome={segmento.nome} />
                        {segmento.nome}
                      </button>
                    )
                  })}
                </div>
                {selectedSegmentNames.length > 0 && <small>Selecionados: {selectedSegmentNames.join(', ')}</small>}
                {fieldErrors.segmentos && <small className="form-error">{fieldErrors.segmentos}</small>}
              </fieldset>
              <div className="investor-ticket-preference">
                <RangeSlider min={0} max={10000000} step={50000} valueMin={investidorValues.ticketMin} valueMax={investidorValues.ticketMax} label="Faixa de investimento" onChange={(ticketMin, ticketMax) => { setInvestidorField('ticketMin', ticketMin); setInvestidorField('ticketMax', ticketMax) }} />
                <small>Preferência privada usada apenas nos filtros e no cálculo de match.</small>
                {fieldErrors.ticketMax && <small className="form-error">{fieldErrors.ticketMax}</small>}
              </div>
              {!usuario.demo && <SubmitArea loading={loading} error={serverError} />}
              </fieldset>
            </form>
        </div>
      </section>
      <EditProfileAside investidorValues={investidorValues} selectedSegmentNames={selectedSegmentNames} />
    </main>
  )
}

function Field({ label, error, children }: { label: ReactNode; error?: string; children: ReactNode }) {
  return (
    <label className="profile-field">
      <span>{label}</span>
      {children}
      {error && <small className="form-error">{error}</small>}
    </label>
  )
}

function SubmitArea({ loading, error }: { loading: boolean; error: string }) {
  useErrorToast(error)
  return (
    <>
      <button className="button button-navy auth-submit" type="submit" disabled={loading}>
        {loading ? 'Salvando...' : 'Salvar alterações'}
        <ArrowRight size={18} aria-hidden="true" />
      </button>
    </>
  )
}

function EditProfileAside({
  investidorValues,
  selectedSegmentNames,
}: {
  investidorValues: InvestidorValues
  selectedSegmentNames: string[]
}) {
  return (
    <aside className="auth-aside" aria-label="Informações sobre o processo">
      <div className="auth-aside-content">
          <>
            <p>Prévia do perfil</p>
            <h2>Veja como você será apresentado.</h2>
            <InvestorProfilePreview
              imagemPerfil={investidorValues.imagemPerfil}
              nome={investidorValues.nome}
              tipo={investidorValues.tipo}
              biografia={investidorValues.biografia}
              segmentos={selectedSegmentNames}
              cidade={investidorValues.cidade}
              estado={investidorValues.estado}
              linkedinUrl={investidorValues.linkedinUrl}
            />
          </>
      </div>
    </aside>
  )
}
