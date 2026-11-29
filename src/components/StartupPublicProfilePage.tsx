import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CircleCheck,
  ExternalLink,
  Globe2,
  HelpCircle,
  Linkedin,
  LoaderCircle,
  MapPin,
  Play,
  Rocket,
  TrendingUp,
  X,
} from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import genericStartupImage from '../assets/generic_Startup.png'
import identityArt from '../assets/startup-onboarding/identity.svg?no-inline'
import tractionArt from '../assets/startup-finalization/traction.svg?no-inline'
import fundingArt from '../assets/startup-finalization/funding.svg?no-inline'
import informationArt from '../assets/quick-actions/profile.svg?no-inline'
import publicationsArt from '../assets/intelligence/summary.svg?no-inline'
import { useAuth } from '../auth/useAuth'
import { traduzirErroApi } from '../lib/apiErrors'
import { useErrorToast } from './ToastProvider'
import { findProfileConnection, useProfileConnections } from '../lib/useProfileConnections'
import {
  alternarCurtida,
  carregarPostsStartup,
  comentarPostagem,
  type FeedPost,
} from '../lib/feedApi'
import { carregarDetalhesStartup, carregarRodadasAbertas, type MatchScoreData, type RodadaDisponivelData, type StartupDetailsData } from '../lib/perfilApi'
import { extrairIdYoutube } from '../utils/videos'
import { Brand } from './Brand'
import { DashboardNavMenu } from './DashboardNavMenu'
import { DashboardArtwork } from './DashboardArtwork'
import { ConnectionProposalModal } from './ConnectionProposalModal'
import { FeedPostCard } from './FeedPostCard'
import { InvestorDetailsModal } from './InvestorDetailsModal'
import { InfoTooltip } from './InfoTooltip'
import { PublicProfileIdentity, PublicProfileSectionTitle } from './PublicProfilePresentation'
import { SegmentIcon } from './SegmentIcon'
import { ThemeToggle } from './ThemeToggle'

interface StartupPublicProfilePageProps {
  startupUserId: string
  postId?: number
  onBack: () => void
  onOpenConversations: () => void
}

export function StartupPublicProfilePage({ startupUserId, postId, onBack, onOpenConversations }: StartupPublicProfilePageProps) {
  const { usuario } = useAuth()
  const [startup, setStartup] = useState<StartupDetailsData | null>(null)
  const [openRound, setOpenRound] = useState<RodadaDisponivelData | null>(null)
  const [match, setMatch] = useState<MatchScoreData | null>(null)
  const [proposalOpen, setProposalOpen] = useState(false)
  const [investorProfileUserId, setInvestorProfileUserId] = useState<string | null>(null)
  const { connections, status: connectionCheck, refresh: refreshConnections, saveConnection } = useProfileConnections(usuario?.tipo === 'investidor' ? usuario.id : undefined)
  const existingConnection = findProfileConnection(connections, startupUserId)
  const canPropose = connectionCheck === 'ready' && !existingConnection
  const [posts, setPosts] = useState<FeedPost[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [busyPost, setBusyPost] = useState<number | null>(null)
  const [openComments, setOpenComments] = useState<number | null>(null)
  const [commentInputs, setCommentInputs] = useState<Record<number, string>>({})

  useEffect(() => {
    let active = true
    setLoading(true)
    setLoadError('')
    void Promise.all([
      carregarDetalhesStartup(startupUserId),
      carregarPostsStartup(startupUserId),
      carregarRodadasAbertas().catch(() => [] as RodadaDisponivelData[]),
    ]).then(([profile, profilePosts, rounds]) => {
      if (!active) return
      setStartup(profile)
      setPosts(profilePosts)
      const startupRound = rounds.find((round) => round.startup.usuarioId === startupUserId) ?? null
      setOpenRound(startupRound)
      setMatch(startupRound?.match ?? null)
    }).catch((error) => {
      if (active) setLoadError(traduzirErroApi(error))
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [startupUserId, usuario?.tipo])

  useEffect(() => {
    if (connectionCheck === 'ready' && existingConnection) setProposalOpen(false)
  }, [connectionCheck, existingConnection])

  useEffect(() => {
    if (!postId || !posts.some((post) => post.id === postId)) return
    const frame = window.requestAnimationFrame(() => {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      document.getElementById(`startup-post-${postId}`)?.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'center' })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [postId, posts])

  const curtir = async (postId: number) => {
    if (busyPost === postId) return
    setBusyPost(postId)
    setActionError('')
    try {
      const result = await alternarCurtida(postId)
      setPosts((current) => current.map((post) => post.id === postId
        ? { ...post, curtidoPorMim: result.curtido, curtidas: result.curtidas }
        : post))
    } catch (error) {
      setActionError(traduzirErroApi(error))
    } finally {
      setBusyPost(null)
    }
  }

  const comentar = async (postId: number) => {
    const conteudo = commentInputs[postId]?.trim()
    if (!conteudo || busyPost === postId) return
    setBusyPost(postId)
    setActionError('')
    try {
      const comment = await comentarPostagem(postId, conteudo)
      setPosts((current) => current.map((post) => post.id === postId
        ? { ...post, comentarios: [...post.comentarios, comment] }
        : post))
      setCommentInputs((current) => ({ ...current, [postId]: '' }))
    } catch (error) {
      setActionError(traduzirErroApi(error))
    } finally {
      setBusyPost(null)
    }
  }

  const youtubeVideoId = startup?.videoPitchUrl ? extrairIdYoutube(startup.videoPitchUrl) : null
  useErrorToast(actionError)
  useErrorToast(loadError)

  return <main id="conteudo" className="dashboard-shell public-profile-page startup-public-page">
    <header className="dashboard-header">
      <div className="dashboard-header-content">
        <div className="dashboard-brand"><DashboardNavMenu /><Brand /><div className="dashboard-user-info"><p className="kicker">Rede Altura</p><h1>Perfil da startup</h1></div></div>
        <div className="dashboard-actions"><ThemeToggle /><button className="button button-ghost button-compact" type="button" onClick={onBack}><ArrowLeft size={17} />Voltar ao feed</button></div>
      </div>
    </header>

    <div className="dashboard-content startup-public-content">
      {loading ? <ProfileStatus icon={<LoaderCircle className="feed-spin" size={34} />} title="Carregando perfil" text="Reunindo as informações públicas e publicações da startup." />
        : loadError || !startup ? <ProfileStatus icon={<BuildingIcon />} title="Perfil indisponível" text={loadError || 'Não foi possível encontrar esta startup.'} action={onBack} />
        : <>
          <section className="startup-public-hero" aria-labelledby="startup-public-title">
            <PublicProfileIdentity
              name={startup.nomeStartup}
              image={startup.imagemPerfil}
              fallback={genericStartupImage}
              headingId="startup-public-title"
              metadata={<>
                <span><SegmentIcon nome={startup.segmentoNome} />{startup.segmentoNome}</span>
                {(startup.cidade || startup.estado) && <span><MapPin size={16} aria-hidden="true" />{[startup.cidade, startup.estado].filter(Boolean).join(', ')}</span>}
              </>}
              actions={<>
                {match && <ProfileMatchIndicator result={match} />}
                <div className="startup-public-links">
                {usuario?.tipo === 'investidor' && (connectionCheck === 'ready' && existingConnection
                  ? <button className="button button-outline button-compact" type="button" onClick={onOpenConversations}><CircleCheck size={16} aria-hidden="true" />{existingConnection.status === 'aceito' ? 'Ver conversas' : 'Proposta enviada'}</button>
                  : openRound && (connectionCheck === 'error'
                    ? <button className="button button-outline button-compact" type="button" onClick={() => void refreshConnections()}>Verificar conexão novamente</button>
                    : connectionCheck === 'loading'
                      ? <button className="button button-outline button-compact" type="button" disabled><LoaderCircle className="feed-spin" size={16} aria-hidden="true" />Verificando conexão…</button>
                      : <button className="button button-navy button-compact" type="button" onClick={() => setProposalOpen(true)}>Tenho interesse<ArrowRight size={16} aria-hidden="true" /></button>))}
                {youtubeVideoId && <StartupPitch videoId={youtubeVideoId} startupName={startup.nomeStartup} />}
                {startup.siteUrl && <a className="button button-outline button-compact" href={startup.siteUrl} target="_blank" rel="noreferrer"><Globe2 size={16} aria-hidden="true" />Site</a>}
                {startup.linkedinUrl && <a className="button button-outline button-compact" href={startup.linkedinUrl} target="_blank" rel="noreferrer"><Linkedin size={16} aria-hidden="true" />LinkedIn</a>}
                </div>
              </>}
            />
            <div className="startup-public-about">
              <h3><DashboardArtwork src={identityArt} size={28} className="public-profile-art" />Sobre a startup</h3>
              <p>{startup.descricao || 'A startup ainda não adicionou uma descrição pública.'}</p>
            </div>
          </section>

          <div className="startup-public-grid">
            <section className="startup-public-activity" aria-labelledby="startup-posts-title">
              <div className="startup-public-section-heading"><h2 id="startup-posts-title">Publicações</h2><span>{posts.length} {posts.length === 1 ? 'publicação' : 'publicações'}</span></div>
              {posts.length === 0 ? <div className="startup-public-empty"><DashboardArtwork src={publicationsArt} size={54} className="public-profile-art" /><h3>Nenhuma publicação ainda</h3><p>As atualizações desta startup aparecerão aqui.</p></div>
                : <div className="feed-stream">{posts.map((post) => <FeedPostCard
                  key={post.id}
                  post={post}
                  id={`startup-post-${post.id}`}
                  highlighted={post.id === postId}
                  busy={busyPost === post.id}
                  commentsOpen={openComments === post.id}
                  commentInput={commentInputs[post.id] ?? ''}
                  onLike={() => void curtir(post.id)}
                  onToggleComments={() => setOpenComments(openComments === post.id ? null : post.id)}
                  onCommentInput={(value) => setCommentInputs((current) => ({ ...current, [post.id]: value }))}
                  onComment={() => void comentar(post.id)}
                  onOpenInvestor={setInvestorProfileUserId}
                  onDeleted={(postId) => setPosts((current) => current.filter((item) => item.id !== postId))}
                />)}</div>}
            </section>

            <aside className="startup-public-sidebar">
              <section className="startup-public-info-card">
                <PublicProfileSectionTitle artwork={tractionArt}>Tração</PublicProfileSectionTitle>
                {startup.tracao ? <>
                  <div className="startup-public-metrics">
                    <Metric label="MRR" value={formatCurrency(startup.tracao.mrr)} missing={startup.tracao.mrr === null} tooltip="Receita recorrente mensal." />
                    <Metric label="Receita mensal" value={formatCurrency(startup.tracao.receitaMensal)} missing={startup.tracao.receitaMensal === null} />
                    <Metric label="Clientes ativos" value={formatNumber(startup.tracao.clientesAtivos)} missing={startup.tracao.clientesAtivos === null} />
                    <Metric label="Crescimento mensal" value={formatPercent(startup.tracao.crescimentoMensal)} missing={startup.tracao.crescimentoMensal === null} positive={(startup.tracao.crescimentoMensal ?? 0) > 0} />
                  </div>
                  {startup.tracao.evidenciaTracao && <p className="startup-public-evidence">{startup.tracao.evidenciaTracao}</p>}
                  <small className="public-profile-reference"><CalendarDays size={14} aria-hidden="true" />Referência: {formatMonth(startup.tracao.mesReferencia)}</small>
                </> : <p className="startup-public-muted">Métricas de tração ainda não informadas.</p>}
              </section>

              {startup.rodada && <section className="startup-public-info-card public-profile-funding">
                <div className="public-profile-card-heading">
                  <PublicProfileSectionTitle artwork={fundingArt}>Captação</PublicProfileSectionTitle>
                  <span className={`startup-public-round-status is-${startup.rodada.status}`}>{startup.rodada.status}</span>
                </div>
                <div className="startup-public-round">
                  <Metric label="Meta de captação" value={formatCurrency(startup.rodada.valorAlvo)} />
                  <Metric label="Equity oferecido" value={formatPercent(startup.rodada.percentualEquityOferecido)} />
                </div>
                <RoundProgress captured={startup.rodada.valorCaptado} target={startup.rodada.valorAlvo} />
              </section>}

              <section className="startup-public-info-card">
                <PublicProfileSectionTitle artwork={informationArt}>Informações</PublicProfileSectionTitle>
                <ul className="startup-public-facts">
                  <li><CalendarDays size={16} aria-hidden="true" /><span><small>Fundação</small>{formatFoundation(startup.dataFundacao)}</span></li>
                  <li><MapPin size={16} aria-hidden="true" /><span><small>Localização</small>{[startup.cidade, startup.estado].filter(Boolean).join(', ') || 'Não informada'}</span></li>
                </ul>
                {startup.segmentosSecundarios.length > 0 && <div className="startup-public-segments">
                  <span>Também atua em</span>
                  <div>{startup.segmentosSecundarios.map((segment) => <span key={segment}><SegmentIcon nome={segment} />{segment}</span>)}</div>
                </div>}
              </section>
            </aside>
          </div>
        </>}
    </div>
    {proposalOpen && openRound && <ConnectionProposalModal rodada={openRound} canSubmit={canPropose} onConflict={() => void refreshConnections()} onClose={() => setProposalOpen(false)} onCreated={(connection) => { saveConnection(connection); setProposalOpen(false) }} />}
    {investorProfileUserId && <InvestorDetailsModal investorUserId={investorProfileUserId} onClose={() => setInvestorProfileUserId(null)} />}
  </main>
}

function StartupPitch({ videoId, startupName }: { videoId: string; startupName: string }) {
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        ref={trigger}
        className="button button-navy button-compact"
        type="button"
        aria-haspopup="dialog"
        aria-controls={id}
        onClick={() => { dialog.current?.showModal(); setOpen(true) }}
      >
        <Play size={16} aria-hidden="true" />Ver pitch
      </button>
      <dialog
        ref={dialog}
        id={id}
        className="startup-pitch-dialog"
        aria-labelledby={`${id}-label ${id}-title`}
        onClose={() => {
          setOpen(false)
          trigger.current?.focus({ preventScroll: true })
        }}
        onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close() }}
      >
        <header className="startup-pitch-heading">
          <div className="startup-pitch-identity">
            <span className="startup-pitch-icon" aria-hidden="true"><Play size={19} /></span>
            <div>
              <p id={`${id}-label`}>Vídeo de pitch</p>
              <h2 id={`${id}-title`}>{startupName}</h2>
            </div>
          </div>
          <button type="button" aria-label="Fechar pitch" onClick={() => dialog.current?.close()}>
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        {open && <div className="startup-pitch-player">
          <iframe
            className="startup-pitch-video"
            src={`https://www.youtube-nocookie.com/embed/${videoId}`}
            title={`Vídeo de pitch de ${startupName}`}
            allow="encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        </div>}
        <footer className="startup-pitch-footer">
          <a href={`https://www.youtube.com/watch?v=${videoId}`} target="_blank" rel="noreferrer">
            Abrir no YouTube <ExternalLink size={15} aria-hidden="true" />
          </a>
        </footer>
      </dialog>
    </>
  )
}

function ProfileStatus({ icon, title, text, action }: { icon: React.ReactNode; title: string; text: string; action?: () => void }) {
  return <section className="startup-public-status" role={action ? 'alert' : 'status'}>{icon}<h2>{title}</h2><p>{text}</p>{action && <button className="button button-navy" type="button" onClick={action}>Voltar ao feed</button>}</section>
}

function BuildingIcon() { return <div className="startup-public-building" aria-hidden="true"><Rocket size={30} /></div> }

function ProfileMatchIndicator({ result }: { result: MatchScoreData }) {
  const tooltipId = 'startup-profile-match-tooltip'
  return <div className="match-indicator startup-profile-match">
    <div className="match-indicator-heading"><span><TrendingUp size={16} aria-hidden="true" /><strong>{result.percentual}% de match</strong></span><div className="match-tooltip-wrap"><button type="button" aria-label="Entenda o cálculo do match" aria-describedby={tooltipId}><HelpCircle size={17} aria-hidden="true" /></button><div className="match-tooltip" id={tooltipId} role="tooltip"><div className="match-tooltip-header"><div><small>Análise personalizada</small><strong>Compatibilidade com sua tese</strong></div><b>{result.percentual}%</b></div><div className="match-tooltip-factors"><ProfileMatchFactor label="Segmentos" score={result.segmentos} max={35} /><ProfileMatchFactor label="Faixa de investimento" score={result.investimento} max={30} /><ProfileMatchFactor label="Tração" score={result.tracao} max={25} /><ProfileMatchFactor label="Localização" score={result.localizacao} max={10} /></div><div className="match-tooltip-reasons"><strong>Por que este resultado?</strong><ul>{result.motivos.map((motivo) => <li className={motivo.positivo ? 'is-positive' : 'is-negative'} key={motivo.texto}>{motivo.texto}</li>)}</ul></div></div></div></div>
    <div className="match-indicator-track" aria-label={`${result.percentual}% de compatibilidade`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={result.percentual}><span style={{ width: `${result.percentual}%` }} /></div>
  </div>
}

function ProfileMatchFactor({ label, score, max }: { label: string; score: number; max: number }) {
  return <div className="match-tooltip-factor"><div><span>{label}</span><strong>{score}/{max}</strong></div><div><span style={{ width: `${Math.round((score / max) * 100)}%` }} /></div></div>
}

function Metric({ label, value, positive, missing, tooltip }: { label: string; value: string; positive?: boolean; missing?: boolean; tooltip?: string }) {
  return <div>
    <span>{label}{tooltip && <InfoTooltip label={label} text={tooltip} />}</span>
    <strong data-state={missing ? 'missing' : positive ? 'positive' : undefined}>{value}</strong>
  </div>
}

function RoundProgress({ captured, target }: { captured: number; target: number }) {
  const percentage = target > 0 ? Math.min(100, Math.round((captured / target) * 100)) : 0
  return <div className="startup-public-progress">
    <div><span>Progresso</span><strong>{percentage}%</strong></div>
    <div role="progressbar" aria-label="Progresso da captação" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percentage}><span style={{ width: `${percentage}%` }} /></div>
    <small>{formatCurrency(captured)} captados</small>
  </div>
}

function formatCurrency(value: number | null) { return value === null ? 'Não informado' : new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(value) }
function formatNumber(value: number | null) { return value === null ? 'Não informado' : new Intl.NumberFormat('pt-BR').format(value) }
function formatPercent(value: number | null) { return value === null ? 'Não informado' : `${formatNumber(value)}%` }
function formatMonth(value: string) { const date = new Date(`${value.slice(0, 7)}-01T00:00:00`); return Number.isNaN(date.getTime()) ? 'Não informada' : new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(date) }
function formatFoundation(value: string | null) { if (!value) return 'Não informada'; const date = new Date(`${value}T00:00:00`); return Number.isNaN(date.getTime()) ? 'Não informada' : new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(date) }
