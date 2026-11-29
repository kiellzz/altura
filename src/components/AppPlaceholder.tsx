import { Bell, CheckCheck, Heart, MessageCircle, Trash2, UserPlus } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import genericInvestorImage from '../assets/generic_Investor.png'
import genericStartupImage from '../assets/generic_Startup.png'
import roundsArtwork from '../assets/overview/open-rounds.svg?no-inline'
import capitalArtwork from '../assets/overview/raised-capital.svg?no-inline'
import notificationsArtwork from '../assets/overview/notifications.svg?no-inline'
import connectionsArtwork from '../assets/quick-actions/conversations.svg?no-inline'
import { useAuth } from '../auth/useAuth'
import { carregarNotificacoes, contarNotificacoesNaoLidas, excluirTodasNotificacoes, marcarNotificacaoComoLida, marcarTodasNotificacoesComoLidas, type NotificationData } from '../lib/notificationApi'
import { resetarDemo } from '../lib/demoApi'
import { traduzirErroApi } from '../lib/apiErrors'
import { subscribeRealtime } from '../lib/realtime'
import { carregarResumoDashboard, type DashboardSummaryData } from '../lib/roundApi'
import { DashboardArtwork } from './DashboardArtwork'
import { OverviewMetricValue } from './OverviewMetricValue'
import { QuickActionAsset } from './QuickActionAsset'
import { useToast } from './ToastProvider'
import { WorkspaceHeader } from './WorkspaceHeader'

interface AppPlaceholderProps {
  /** Chamado após a exclusão do perfil com sucesso (leva o usuário ao /onboarding). */
  onExcluido: () => void
}

export function AppPlaceholder({ onExcluido }: AppPlaceholderProps) {
  const { usuario } = useAuth()
  const isStartup = usuario?.tipo === 'startup'
  const [notifications, setNotifications] = useState<NotificationData[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [notificationsLoading, setNotificationsLoading] = useState(true)
  const [summary, setSummary] = useState<DashboardSummaryData | null>(null)
  const [resettingDemo, setResettingDemo] = useState(false)
  const { showError } = useToast()

  const refreshNotifications = useCallback(async (silent = false) => {
    if (!silent) setNotificationsLoading(true)
    try {
      const [items, count] = await Promise.all([
        carregarNotificacoes(),
        contarNotificacoesNaoLidas(),
      ])
      setNotifications(items)
      setUnreadCount(count.naoLidas)
    } catch {
      // O painel continua utilizável mesmo se o módulo ainda não estiver disponível.
    } finally {
      if (!silent) setNotificationsLoading(false)
    }
  }, [])

  const refreshSummary = useCallback(async () => {
    try { setSummary(await carregarResumoDashboard()) }
    catch { /* Mantém o último resumo conhecido durante indisponibilidades breves. */ }
  }, [])

  useEffect(() => {
    void refreshNotifications()
    void refreshSummary()
    const intervalId = window.setInterval(() => {
      void refreshNotifications(true)
      void refreshSummary()
    }, 60000)
    return () => window.clearInterval(intervalId)
  }, [refreshNotifications, refreshSummary])

  useEffect(() => subscribeRealtime((event) => {
    if (event.type === 'notification.changed') void refreshNotifications(true)
    if (event.type === 'connection.changed' || event.type === 'connection.deleted'
      || event.type === 'proposal.changed' || event.type === 'round.changed') void refreshSummary()
  }), [refreshNotifications, refreshSummary])

  const markRead = (notification: NotificationData) => {
    if (notification.lida) return
    setNotifications((current) => current.map((item) => item.id === notification.id ? { ...item, lida: true } : item))
    setUnreadCount((current) => Math.max(0, current - 1))
    void marcarNotificacaoComoLida(notification.id).catch(() => void refreshNotifications(true))
  }

  const markAllRead = async () => {
    setNotifications((current) => current.map((item) => ({ ...item, lida: true })))
    setUnreadCount(0)
    try {
      await marcarTodasNotificacoesComoLidas()
    } catch {
      void refreshNotifications(true)
    }
  }

  const clearNotifications = async () => {
    if (!window.confirm('Limpar toda a lista de notificações? Esta ação não pode ser desfeita.')) return
    try {
      await excluirTodasNotificacoes()
      setNotifications([])
      setUnreadCount(0)
    } catch {
      void refreshNotifications(true)
    }
  }

  const resetDemo = async () => {
    if (!usuario?.demo || resettingDemo) return
    if (!window.confirm('Resetar a demonstração? Investimentos, propostas, mensagens e conexões entre as duas contas de teste voltarão ao estado inicial.')) return
    setResettingDemo(true)
    try {
      await resetarDemo()
      window.localStorage.removeItem(`altura:simulated-paid-proposals:${usuario.id}`)
      window.location.reload()
    } catch (error) {
      showError(traduzirErroApi(error))
      setResettingDemo(false)
    }
  }

  return (
    <main id="conteudo" className="dashboard-shell dashboard-shell--workspace">
      <WorkspaceHeader onExcluido={onExcluido} onResetDemo={() => void resetDemo()} resettingDemo={resettingDemo} />

      <div className="dashboard-content">
        <section className="workspace-welcome" aria-labelledby="workspace-welcome-title">
          <p className="workspace-welcome-context">{isStartup ? 'Painel da startup' : 'Painel do investidor'}</p>
          <h1 id="workspace-welcome-title">Olá, {usuario?.nome.trim() || 'bem-vindo(a)'}</h1>
          <p className="workspace-welcome-description">
            {isStartup
              ? 'Acompanhe sua captação, sua tração e as conversas com investidores.'
              : 'Encontre rodadas de captação e acompanhe suas conexões com startups.'}
          </p>
        </section>
        <section className="dashboard-section">
          <div className="section-header">
            <h2>Visão geral</h2>
            <p className="section-description">
              {isStartup
                ? 'Acompanhe o progresso da sua startup e suas rodadas de captação.'
                : 'Acompanhe suas conexões e oportunidades de investimento.'}
            </p>
          </div>

          <div className="stats-grid">
            <OverviewCard
              label={isStartup ? 'Rodadas abertas' : 'Conexões'}
              value={summary?.quantidadePrincipal ?? 0}
              artwork={isStartup ? roundsArtwork : connectionsArtwork}
            />
            <OverviewCard
              label={isStartup ? 'Valor captado' : 'Investimentos'}
              value={summary?.valorTotal ?? 0}
              artwork={capitalArtwork}
              format={formatarMoeda}
              capital
            />
            <OverviewCard
              label="Notificações"
              value={unreadCount}
              artwork={notificationsArtwork}
              caption={unreadCount === 1 ? '1 nova interação' : `${unreadCount} novas interações`}
              unread={unreadCount > 0}
              onClick={() => document.querySelector('#notificacoes')?.scrollIntoView({
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
              })}
            />
          </div>
        </section>

        <section className="dashboard-section" id="notificacoes">
          <div className="section-header">
            <div><h2>Notificações</h2><p className="section-description">Conexões, mensagens e interações recentes com seu perfil.</p></div>
            {notifications.length > 0 && <div className="notification-actions">
              {unreadCount > 0 && <button className="button button-ghost button-compact" type="button" onClick={() => void markAllRead()}><CheckCheck size={17} />Marcar todas como lidas</button>}
              <button className="button button-ghost button-compact notification-clear" type="button" onClick={() => void clearNotifications()}><Trash2 size={17} />Limpar lista</button>
            </div>}
          </div>
          <NotificationCenter notifications={notifications} loading={notificationsLoading} onRead={markRead} startupUserId={isStartup ? usuario?.id : undefined} />
        </section>

        <section className="dashboard-section">
          <div className="section-header">
            <h2>Ações rápidas</h2>
            <p className="section-description">
              {isStartup
                ? 'Gerencie seu perfil e veja como ele aparece para investidores.'
                : 'Gerencie seu perfil e descubra novas oportunidades.'}
            </p>
          </div>

          <div className={`quick-actions ${isStartup ? 'quick-actions--startup' : 'quick-actions--investor'}`}>
            {isStartup && (
              <a className="quick-action-card quick-action-card--intelligence" href="/app/intelligence">
                <QuickActionAsset name="intelligence" />
                <div className="quick-action-content">
                  <div className="quick-action-title-row">
                    <h3>Altura Intelligence</h3>
                    <span className="beta-pill">BETA</span>
                  </div>
                  <p>Análise estratégica e financeira com IA</p>
                </div>
              </a>
            )}

            <a className="quick-action-card" href="/feed">
              <QuickActionAsset name="traction" />
              <div className="quick-action-content">
                <h3>Feed de tração</h3>
                <p>{isStartup ? 'Publique avanços e acompanhe a rede' : 'Busque startups e sinais de tração'}</p>
              </div>
            </a>

            <a className="quick-action-card" href="/conversas">
              <QuickActionAsset name="conversations" />
              <div className="quick-action-content">
                <h3>Conexões e conversas</h3>
                <p>{isStartup ? 'Responda investidores e converse' : 'Acompanhe propostas e negociações'}</p>
              </div>
            </a>

            {!isStartup && <a className="quick-action-card" href="/explorar-rodadas">
              <QuickActionAsset name="funding" />
              <div className="quick-action-content">
                <h3>Explorar rodadas</h3>
                <p>Encontre oportunidades</p>
              </div>
            </a>}

            {isStartup && usuario && <a className="quick-action-card" href={`/startups/${encodeURIComponent(usuario.id)}`}>
              <QuickActionAsset name="profile" />
              <div className="quick-action-content">
                <h3>Ver perfil</h3>
                <p>Confira sua apresentação pública</p>
              </div>
            </a>}

            {isStartup && <a className="quick-action-card" href="/rodadas">
              <QuickActionAsset name="funding" />
              <div className="quick-action-content"><h3>Gerenciar rodada</h3><p>Abra, edite e acompanhe captações</p></div>
            </a>}

            <a className="quick-action-card" href="/editar-perfil">
              <QuickActionAsset name="editProfile" />
              <div className="quick-action-content">
                <h3>Editar perfil</h3>
                <p>{usuario?.demo ? 'Consulte os dados protegidos da demonstração' : 'Atualize suas informações'}</p>
              </div>
            </a>
          </div>
        </section>
      </div>
    </main>
  )
}

function OverviewCard({ label, value, artwork, format, capital, caption, unread, onClick }: {
  label: string
  value: number
  artwork: string
  format?: (value: number) => string
  capital?: boolean
  caption?: string
  unread?: boolean
  onClick?: () => void
}) {
  const content = (
    <>
      <div className="stat-content">
        <p className="stat-label">{label}</p>
        <OverviewMetricValue value={value} format={format} />
        {caption && <small>{caption}</small>}
      </div>
      <DashboardArtwork src={artwork} size={112} className="overview-art">
        {unread && <span className="overview-notification-dot" />}
      </DashboardArtwork>
    </>
  )

  return onClick
    ? <button className="stat-card notification-stat-card" type="button" onClick={onClick}>{content}</button>
    : <div className={capital ? 'stat-card stat-card--capital' : 'stat-card'}>{content}</div>
}

function NotificationCenter({ notifications, loading, onRead, startupUserId }: { notifications: NotificationData[]; loading: boolean; onRead: (notification: NotificationData) => void; startupUserId?: string }) {
  if (loading) return <div className="activity-placeholder notification-empty"><div className="activity-empty"><div className="activity-icon"><Bell size={42} /></div><h3>Carregando notificações</h3><p>Buscando as interações mais recentes.</p></div></div>
  if (notifications.length === 0) return <div className="activity-placeholder notification-empty"><div className="activity-empty"><div className="activity-icon"><Bell size={42} /></div><h3>Nenhuma notificação ainda</h3><p>Novas conexões, mensagens, curtidas e comentários aparecerão aqui.</p></div></div>

  return <div className="notification-center">
    {notifications.map((notification) => {
      const fallback = notification.atorTipo === 'investidor' ? genericInvestorImage : genericStartupImage
      return <a
        className={`notification-item${notification.lida ? '' : ' is-unread'}`}
        href={notificationDestination(notification, startupUserId)}
        key={notification.id}
        onClick={() => onRead(notification)}
      >
        <div className="notification-avatar"><img src={notification.atorImagem || fallback} alt={notification.atorImagem ? `Imagem de perfil de ${notification.atorNome}` : ''} /><span><NotificationTypeIcon type={notification.tipo} /></span></div>
        <div className="notification-copy"><div><strong>{notification.titulo}</strong><time dateTime={notification.criadoEm}>{relativeTime(notification.criadoEm)}</time></div><p><b>{notification.atorNome}</b> {notification.mensagem}</p></div>
        {!notification.lida && <span className="notification-unread-dot" aria-label="Não lida" />}
      </a>
    })}
  </div>
}

function notificationDestination(notification: NotificationData, startupUserId?: string) {
  if ((notification.tipo === 'curtida' || notification.tipo === 'comentario') && startupUserId) {
    return `/startups/${encodeURIComponent(startupUserId)}?post=${notification.referenciaId}`
  }
  return notification.destino
}

function NotificationTypeIcon({ type }: { type: NotificationData['tipo'] }) {
  if (type === 'curtida') return <Heart size={12} fill="currentColor" />
  if (type === 'comentario' || type === 'mensagem') return <MessageCircle size={12} />
  return <UserPlus size={12} />
}

function relativeTime(value: string) {
  const date = new Date(value)
  const seconds = Math.round((date.getTime() - Date.now()) / 1000)
  const formatter = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' })
  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]]
  for (const [unit, size] of units) if (Math.abs(seconds) >= size) return formatter.format(Math.round(seconds / size), unit)
  return 'agora'
}

const currencyFormatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })

function formatarMoeda(value: number) {
  return currencyFormatter.format(value)
}
