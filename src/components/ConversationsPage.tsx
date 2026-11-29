import { ArrowLeft, Check, CheckCircle2, CircleDollarSign, Clock3, CreditCard, FlaskConical, ImagePlus, LoaderCircle, LogOut, MessageCircle, Plus, QrCode, Send, ShieldCheck, Trash2, X } from 'lucide-react'
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import genericInvestorImage from '../assets/generic_Investor.png'
import genericStartupImage from '../assets/generic_Startup.png'
import conversationArt from '../assets/quick-actions/conversations.svg?no-inline'
import fundingArt from '../assets/quick-actions/funding.svg?no-inline'
import { signOut } from '../auth/authApi'
import { useAuth } from '../auth/useAuth'
import {
  carregarConexoes,
  carregarMensagens,
  carregarPropostas,
  cancelarProposta,
  criarProposta,
  enviarMensagem,
  excluirConexao,
  responderProposta,
  responderConexao,
  type ConnectionData,
  type MessageData,
  type ProposalData,
} from '../lib/connectionApi'
import { traduzirErroApi } from '../lib/apiErrors'
import { subscribeRealtime } from '../lib/realtime'
import { comprimirImagemFeed } from '../utils/imagemFeed'
import { Brand } from './Brand'
import { DashboardArtwork } from './DashboardArtwork'
import { DashboardNavMenu } from './DashboardNavMenu'
import { InvestorDetailsModal } from './InvestorDetailsModal'
import { ThemeToggle } from './ThemeToggle'
import { useToast } from './ToastProvider'
import { ZoomableImage } from './ZoomableImage'
import './ConversationsPage.css'

interface ConversationsPageProps { onBack: () => void; onOpenStartup: (userId: string) => void }

const statusLabels = { pendente: 'Pendente', aceito: 'Conexão ativa', recusado: 'Recusada' } as const

export function ConversationsPage({ onBack, onOpenStartup }: ConversationsPageProps) {
  const { usuario } = useAuth()
  const [connections, setConnections] = useState<ConnectionData[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [messages, setMessages] = useState<MessageData[]>([])
  const [proposals, setProposals] = useState<ProposalData[]>([])
  const [proposalValue, setProposalValue] = useState('')
  const [proposalMessage, setProposalMessage] = useState('')
  const [proposalFormOpen, setProposalFormOpen] = useState(false)
  const [paymentProposal, setPaymentProposal] = useState<ProposalData | null>(null)
  const [paidProposalIds, setPaidProposalIds] = useState<number[]>(() => readSimulatedPayments(usuario?.id))
  const [draft, setDraft] = useState('')
  const [pendingImage, setPendingImage] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState('')
  const [processingImage, setProcessingImage] = useState(false)
  const [loading, setLoading] = useState(true)
  const [messagesLoading, setMessagesLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const { showError } = useToast()
  const [investorProfileUserId, setInvestorProfileUserId] = useState<string | null>(null)
  const selectedIdRef = useRef<number | null>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)

  const selected = useMemo(
    () => connections.find((connection) => connection.id === selectedId) ?? null,
    [connections, selectedId],
  )

  const openCounterpartProfile = (connection: ConnectionData) => {
    if (connection.contraparte.tipo === 'startup') {
      onOpenStartup(connection.contraparte.usuarioId)
    } else {
      setInvestorProfileUserId(connection.contraparte.usuarioId)
    }
  }

  useEffect(() => {
    selectedIdRef.current = selectedId
  }, [selectedId])

  useEffect(() => () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview)
  }, [imagePreview])

  useEffect(() => {
    setPendingImage(null)
    setImagePreview('')
    if (imageInputRef.current) imageInputRef.current.value = ''
  }, [selectedId])

  useEffect(() => {
    setPaidProposalIds(readSimulatedPayments(usuario?.id))
  }, [usuario?.id])

  const loadConnections = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true)
    try {
      const items = await carregarConexoes()
      setConnections(items)
      setSelectedId((current) => current && items.some((item) => item.id === current)
        ? current
        : items[0]?.id ?? null)
    } catch (requestError) {
      showError(traduzirErroApi(requestError))
    } finally {
      if (showLoading) setLoading(false)
    }
  }, [])

  const loadMessages = useCallback(async (connectionId: number, showLoading = false) => {
    if (showLoading) setMessagesLoading(true)
    try {
      setMessages(await carregarMensagens(connectionId))
      setConnections((current) => current.map((item) => item.id === connectionId
        ? { ...item, naoLidas: 0 }
        : item))
    } catch (requestError) {
      showError(traduzirErroApi(requestError))
    } finally {
      if (showLoading) setMessagesLoading(false)
    }
  }, [])

  const loadProposals = useCallback(async (connectionId: number) => {
    try { setProposals(await carregarPropostas(connectionId)) }
    catch (requestError) { showError(traduzirErroApi(requestError)) }
  }, [showError])

  useEffect(() => {
    void loadConnections(true)
    const timer = window.setInterval(() => void loadConnections(), 10000)
    return () => window.clearInterval(timer)
  }, [loadConnections])

  useEffect(() => {
    setProposalFormOpen(false)
    if (!selected) { setProposals([]); return }
    void loadProposals(selected.id)
  }, [loadProposals, selected?.id])

  useEffect(() => {
    if (!selected || selected.status !== 'aceito') {
      setMessages([])
      return
    }
    void loadMessages(selected.id, true)
    const timer = window.setInterval(() => void loadMessages(selected.id), 30000)
    return () => window.clearInterval(timer)
  }, [loadMessages, selected?.id, selected?.status])

  useEffect(() => subscribeRealtime((event) => {
    if (event.type === 'message.created') {
      void loadConnections()
      if (event.connectionId === selectedIdRef.current) {
        setMessages((current) => current.some((message) => message.id === event.message.id)
          ? current
          : [...current, event.message])
      }
      return
    }
    if (event.type === 'connection.deleted') {
      if (event.connectionId === selectedIdRef.current) {
        setMessages([])
      }
      void loadConnections()
      return
    }
    if (event.type === 'connection.changed') {
      void loadConnections()
      return
    }
    if (event.type === 'proposal.changed') {
      void loadConnections()
      if (event.connectionId === selectedIdRef.current) void loadProposals(event.connectionId)
    }
  }), [loadConnections, loadProposals])

  const submitProposal = async (event: FormEvent) => {
    event.preventDefault()
    if (!selected || busy || Number(proposalValue) <= 0) return
    setBusy(true)
    try {
      const created = await criarProposta(selected.id, Number(proposalValue), proposalMessage)
      setProposals((current) => [...current.map((item) => item.status === 'pendente' ? { ...item, status: 'substituida' as const } : item), created])
      setProposalValue(''); setProposalMessage('')
      setProposalFormOpen(false)
    } catch (requestError) { showError(traduzirErroApi(requestError)) }
    finally { setBusy(false) }
  }

  const changeProposal = async (proposal: ProposalData, status: 'aceita' | 'recusada' | 'cancelada') => {
    if (busy) return
    setBusy(true)
    try {
      if (status === 'cancelada') await cancelarProposta(proposal.id)
      else await responderProposta(proposal.id, status)
      await loadProposals(proposal.connectionId)
      void loadConnections()
    } catch (requestError) { showError(traduzirErroApi(requestError)) }
    finally { setBusy(false) }
  }

  const respond = async (status: 'aceito' | 'recusado') => {
    if (!selected || busy) return
    setBusy(true)
    try {
      const updated = await responderConexao(selected.id, status)
      if (status === 'recusado') {
        setConnections((current) => current.filter((item) => item.id !== updated.id))
        setSelectedId((current) => current === updated.id ? null : current)
        setMessages([])
      } else {
        setConnections((current) => current.map((item) => item.id === updated.id ? updated : item))
      }
    } catch (requestError) {
      showError(traduzirErroApi(requestError))
    } finally {
      setBusy(false)
    }
  }

  const send = async (event: FormEvent) => {
    event.preventDefault()
    if (!selected || (!draft.trim() && !pendingImage) || busy || processingImage) return
    setBusy(true)
    try {
      const message = await enviarMensagem(selected.id, draft.trim(), pendingImage)
      setMessages((current) => [...current, message])
      setDraft('')
      setPendingImage(null)
      setImagePreview('')
      if (imageInputRef.current) imageInputRef.current.value = ''
      void loadConnections()
    } catch (requestError) {
      showError(traduzirErroApi(requestError))
    } finally {
      setBusy(false)
    }
  }

  const selectImage = async (file?: File) => {
    if (!file || processingImage) return
    setProcessingImage(true)
    try {
      const processed = await comprimirImagemFeed(file)
      setPendingImage(processed.arquivo)
      setImagePreview(URL.createObjectURL(processed.arquivo))
    } catch (error) {
      showError(error instanceof Error ? error.message : 'Não foi possível processar a imagem.')
    } finally {
      setProcessingImage(false)
      if (imageInputRef.current) imageInputRef.current.value = ''
    }
  }

  const removePendingImage = () => {
    setPendingImage(null)
    setImagePreview('')
    if (imageInputRef.current) imageInputRef.current.value = ''
  }

  const removeConnection = async () => {
    if (!selected || busy) return
    const isRequester = selected.solicitanteUsuarioId === usuario?.id
    const confirmation = usuario?.tipo === 'investidor' && isRequester
      ? `Cancelar a proposta enviada para ${selected.contraparte.nome}? Todo o histórico desta conexão será apagado.`
      : isRequester
        ? `Cancelar a solicitação enviada para ${selected.contraparte.nome}? Todo o histórico desta conexão será apagado.`
        : `Excluir a conexão com ${selected.contraparte.nome}? Todo o histórico de mensagens será apagado.`
    if (!window.confirm(confirmation)) return
    setBusy(true)
    try {
      await excluirConexao(selected.id)
      setMessages([])
      await loadConnections()
    } catch (requestError) {
      showError(traduzirErroApi(requestError))
    } finally {
      setBusy(false)
    }
  }

  const completeSimulatedPayment = (proposalId: number) => {
    setPaidProposalIds((current) => {
      const next = current.includes(proposalId) ? current : [...current, proposalId]
      window.localStorage.setItem(simulatedPaymentsKey(usuario?.id), JSON.stringify(next))
      return next
    })
  }

  const requester = selected?.solicitanteUsuarioId === usuario?.id
  const chatOpen = selected?.status === 'aceito'
  const removeLabel = requester ? (usuario?.tipo === 'investidor' ? 'Cancelar proposta' : 'Cancelar solicitação') : 'Excluir conexão'

  return (
    <main id="conteudo" className="dashboard-shell conversations-page">
      <header className="dashboard-header conversations-nav">
        <div className="dashboard-header-content">
          <div className="dashboard-brand"><DashboardNavMenu /><Brand /></div>
          <div className="dashboard-actions">
            <ThemeToggle />
            <button className="button button-ghost button-compact" type="button" aria-label="Painel" onClick={onBack}>
              <ArrowLeft size={16} aria-hidden="true" /><span>Painel</span>
            </button>
            <button className="button button-outline button-compact" type="button" aria-label="Sair" onClick={() => void signOut()}>
              <LogOut size={16} aria-hidden="true" /><span>Sair</span>
            </button>
          </div>
        </div>
      </header>

      <div className="dashboard-content conversations-content">
        <header className="conversations-hero">
          <DashboardArtwork src={conversationArt} size={60} className="conversations-hero-art" />
          <div>
            <h1>Conexões e conversas</h1>
            <p>Acompanhe sua rede, converse e negocie propostas de investimento.</p>
          </div>
        </header>

        <div className="conversations-shell">
          <aside className="conversation-list" aria-labelledby="conversation-list-title">
            <header className="conversation-list-heading">
              <h2 id="conversation-list-title">Conexões</h2>
              {!loading && <span className="conversation-list-count">{connections.length} {connections.length === 1 ? 'contato' : 'contatos'}</span>}
            </header>
            {loading ? (
              <ConversationEmpty loading icon={<LoaderCircle className="conversation-spinner" size={24} aria-hidden="true" />} title="Carregando conexões" />
            ) : connections.length === 0 ? (
              <ConversationEmpty icon={<MessageCircle size={25} aria-hidden="true" />} title="Nenhuma conexão" text={usuario?.tipo === 'investidor' ? 'Demonstre interesse em uma rodada para começar.' : 'Novas solicitações aparecerão aqui.'} />
            ) : (
              <ul className="conversation-list-items" role="list">
                {connections.map((connection) => {
                  const active = connection.id === selectedId
                  const unread = connection.naoLidas > 0
                  const negotiating = proposals.some((proposal) => proposal.connectionId === connection.id && proposal.status === 'pendente')
                  return (
                    <li key={connection.id} className="conversation-contact" data-selected={active || undefined} data-unread={unread || undefined}>
                      <button
                        className="conversation-contact-select"
                        type="button"
                        aria-current={active ? 'true' : undefined}
                        aria-label={`Abrir conversa com ${connection.contraparte.nome}${unread ? `, mensagens não lidas: ${connection.naoLidas}` : ''}`}
                        onClick={() => setSelectedId(connection.id)}
                      />
                      <button className="conversation-contact-avatar" type="button" tabIndex={-1} aria-label={`Ver perfil de ${connection.contraparte.nome}`} onClick={() => openCounterpartProfile(connection)}>
                        <Avatar imagem={connection.contraparte.imagemPerfil} tipo={connection.contraparte.tipo} />
                      </button>
                      <div className="conversation-list-copy">
                        <button className="conversation-contact-name" type="button" onClick={() => openCounterpartProfile(connection)} aria-label={`Ver perfil de ${connection.contraparte.nome}`}>{connection.contraparte.nome}</button>
                        <small>{counterpartSubtitle(connection)}</small>
                        <div className="conversation-contact-meta">
                          <ConnectionStatus status={connection.status} />
                          {negotiating && <span className="conversation-negotiating">Proposta pendente</span>}
                        </div>
                      </div>
                      {unread && <span className="conversation-unread" aria-hidden="true">{connection.naoLidas}</span>}
                    </li>
                  )
                })}
              </ul>
            )}
          </aside>

          <section className="conversation-panel" aria-label="Conversa">
            {!selected ? (
              <ConversationEmpty
                icon={<DashboardArtwork src={conversationArt} size={55} className="conversation-empty-art" />}
                title={loading ? 'Preparando suas conversas' : connections.length ? 'Selecione uma conexão' : 'Suas conversas aparecerão aqui'}
                text={!loading && connections.length ? 'Escolha um contato para abrir a conversa.' : undefined}
              />
            ) : (
              <>
                <header className="conversation-panel-header">
                  <button className="conversation-panel-identity" type="button" onClick={() => openCounterpartProfile(selected)} aria-label={`Ver perfil de ${selected.contraparte.nome}`}>
                    <Avatar imagem={selected.contraparte.imagemPerfil} tipo={selected.contraparte.tipo} large />
                    <span>
                      <span className="conversation-panel-name">{selected.contraparte.nome}</span>
                      <span className="conversation-panel-meta">
                        <span>{counterpartSubtitle(selected)}</span>
                        <ConnectionStatus status={selected.status} />
                      </span>
                    </span>
                  </button>
                  <button className="button connection-delete" type="button" disabled={busy} aria-label={removeLabel} title={removeLabel} onClick={() => void removeConnection()}>
                    {requester ? <X size={16} aria-hidden="true" /> : <Trash2 size={16} aria-hidden="true" />}
                    <span>{removeLabel}</span>
                  </button>
                </header>

                {chatOpen && (
                  <ProposalNegotiation
                    proposals={proposals} currentUserId={usuario?.id ?? ''} isInvestor={usuario?.tipo === 'investidor'} paidProposalIds={paidProposalIds}
                    value={proposalValue} message={proposalMessage} busy={busy} composerOpen={proposalFormOpen}
                    onValue={setProposalValue} onMessage={setProposalMessage}
                    onOpenComposer={() => setProposalFormOpen(true)}
                    onCloseComposer={() => { setProposalFormOpen(false); setProposalValue(''); setProposalMessage('') }}
                    onOpenPayment={setPaymentProposal} onSubmit={submitProposal} onChange={changeProposal}
                  />
                )}

                <section className="conversation-chat" aria-labelledby="conversation-chat-title">
                  <h2 id="conversation-chat-title" className="sr-only">Mensagens</h2>
                  <div className="conversation-messages" role="log" aria-labelledby="conversation-chat-title">
                    <ConversationDay timestamp={selected.criadoEm} />
                    <ConversationMessage
                      initial
                      mine={requester}
                      sender={selected.contraparte.nome}
                      sentAt={selected.criadoEm}
                      content={selected.mensagemInicial}
                      initialProposal={selected.valorProposto}
                    />
                    {chatOpen && (messagesLoading ? (
                      <p className="conversation-history-note" role="status"><LoaderCircle className="conversation-spinner" size={15} aria-hidden="true" />Carregando mensagens…</p>
                    ) : messages.length === 0 ? (
                      <p className="conversation-history-note">Envie uma mensagem para continuar a conversa.</p>
                    ) : messages.map((message, index) => {
                      const previous = messages[index - 1]
                      const newDay = formatConversationDay(message.criadoEm) !== formatConversationDay(previous?.criadoEm ?? selected.criadoEm)
                      return (
                        <Fragment key={message.id}>
                          {newDay && <ConversationDay timestamp={message.criadoEm} />}
                          <ConversationMessage
                            mine={message.remetenteId === usuario?.id}
                            continues={!newDay && previous?.remetenteId === message.remetenteId}
                            sender={message.remetenteNome}
                            sentAt={message.criadoEm}
                            content={message.conteudo}
                            imageUrl={message.imagemUrl}
                          />
                        </Fragment>
                      )
                    }))}
                  </div>
                  {chatOpen && (
                    <form className="conversation-compose" onSubmit={send}>
                      {imagePreview && (
                        <div className="conversation-image-preview">
                          <img src={imagePreview} alt="Prévia da imagem a enviar" />
                          <div><strong>Imagem comprimida</strong><small>{formatBytes(pendingImage?.size ?? 0)} · WebP</small></div>
                          <button type="button" onClick={removePendingImage} aria-label="Remover imagem"><X size={18} aria-hidden="true" /></button>
                        </div>
                      )}
                      <div className="conversation-compose-row">
                        <input ref={imageInputRef} hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void selectImage(event.target.files?.[0])} />
                        <button className="conversation-attach" type="button" disabled={busy || processingImage} onClick={() => imageInputRef.current?.click()} aria-label={processingImage ? 'Processando imagem' : 'Adicionar imagem'} title="Adicionar imagem">
                          {processingImage ? <LoaderCircle className="conversation-spinner" size={20} aria-hidden="true" /> : <ImagePlus size={20} aria-hidden="true" />}
                        </button>
                        <textarea maxLength={1000} rows={2} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={pendingImage ? 'Adicione uma legenda (opcional)…' : 'Escreva uma mensagem…'} aria-label="Nova mensagem" />
                        <button className="button conversation-primary conversation-send" type="submit" disabled={(!draft.trim() && !pendingImage) || busy || processingImage} aria-label="Enviar mensagem">
                          {busy ? <LoaderCircle className="conversation-spinner" size={18} aria-hidden="true" /> : <Send size={18} aria-hidden="true" />}
                          <span>Enviar</span>
                        </button>
                      </div>
                    </form>
                  )}
                </section>

                {selected.status === 'pendente' && !requester ? (
                  <div className="connection-decision">
                    <Clock3 size={25} aria-hidden="true" />
                    <h3>{usuario?.tipo === 'investidor' ? 'Esta startup quer conversar' : 'Este investidor quer conversar'}</h3>
                    <p>Aceite para liberar o chat ou recuse a conexão.</p>
                    <div>
                      <button className="button button-outline" type="button" disabled={busy} onClick={() => void respond('recusado')}><X size={17} aria-hidden="true" />Recusar</button>
                      <button className="button conversation-primary" type="button" disabled={busy} onClick={() => void respond('aceito')}><Check size={17} aria-hidden="true" />Aceitar conexão</button>
                    </div>
                  </div>
                ) : selected.status === 'pendente' ? (
                  <ConversationEmpty icon={<Clock3 size={25} aria-hidden="true" />} title="Aguardando resposta" text={`${selected.contraparte.nome} recebeu sua solicitação. O chat será liberado após o aceite.`} />
                ) : selected.status === 'recusado' ? (
                  <ConversationEmpty icon={<X size={25} aria-hidden="true" />} title="Conexão não aceita" text="Esta solicitação foi encerrada." />
                ) : null}
              </>
            )}
          </section>
        </div>
      </div>
      {investorProfileUserId && <InvestorDetailsModal investorUserId={investorProfileUserId} onClose={() => setInvestorProfileUserId(null)} />}
      {paymentProposal && <PaymentSimulationModal proposal={paymentProposal} startupName={selected?.contraparte.tipo === 'startup' ? selected.contraparte.nome : undefined} onClose={() => setPaymentProposal(null)} onComplete={() => completeSimulatedPayment(paymentProposal.id)} />}
    </main>
  )
}

const conversationDayFormatter = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' })
const formatConversationDay = (timestamp: string) => conversationDayFormatter.format(new Date(timestamp))

function ConversationDay({ timestamp }: { timestamp: string }) {
  return <div className="conversation-day"><time dateTime={timestamp}>{formatConversationDay(timestamp)}</time></div>
}

function ConversationMessage({ initial, mine, continues, sender, sentAt, content, imageUrl, initialProposal }: {
  initial?: boolean
  mine: boolean
  continues?: boolean
  sender: string
  sentAt: string
  content: string | null
  imageUrl?: string | null
  initialProposal?: number | null
}) {
  return (
    <article className={`conversation-message${mine ? ' is-mine' : ''}${continues ? ' is-continuation' : ''}${imageUrl ? ' has-image' : ''}`}>
      {initial && <span className="conversation-message-origin">Início da conversa</span>}
      <div className="conversation-message-meta">
        <strong className={continues ? 'sr-only' : undefined}>{mine ? 'Você' : sender}</strong>
        <time dateTime={sentAt}>{formatDateTime(sentAt)}</time>
      </div>
      {imageUrl && <ZoomableImage className="conversation-message-image" src={imageUrl} alt={`Imagem enviada por ${mine ? 'você' : sender}`} />}
      {content && <p>{content}</p>}
      {initialProposal != null && <div className="conversation-initial-proposal"><span>Proposta inicial</span><strong>{formatCurrency(initialProposal)}</strong></div>}
    </article>
  )
}

function ConnectionStatus({ status }: { status: ConnectionData['status'] }) {
  return <span className="connection-status" data-status={status}>{statusLabels[status]}</span>
}

function ConversationEmpty({ icon, title, text, loading }: { icon: ReactNode; title: string; text?: string; loading?: boolean }) {
  return (
    <div className="conversation-empty" role={loading ? 'status' : undefined}>
      <span className="conversation-empty-icon" aria-hidden="true">{icon}</span>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
    </div>
  )
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  return `${(bytes / 1024).toFixed(0)} KB`
}

interface ProposalNegotiationProps {
  proposals: ProposalData[]
  currentUserId: string
  isInvestor: boolean
  paidProposalIds: number[]
  value: string
  message: string
  busy: boolean
  composerOpen: boolean
  onValue: (value: string) => void
  onMessage: (value: string) => void
  onOpenComposer: () => void
  onCloseComposer: () => void
  onOpenPayment: (proposal: ProposalData) => void
  onSubmit: (event: FormEvent) => void
  onChange: (proposal: ProposalData, status: 'aceita' | 'recusada' | 'cancelada') => void
}

const proposalStatusLabels = { aceita: 'Aceita', recusada: 'Recusada', cancelada: 'Cancelada', substituida: 'Substituída' } as const

function ProposalNegotiation({ proposals, currentUserId, isInvestor, paidProposalIds, value, message, busy, composerOpen, onValue, onMessage, onOpenComposer, onCloseComposer, onOpenPayment, onSubmit, onChange }: ProposalNegotiationProps) {
  const pending = proposals.find((item) => item.status === 'pendente')
  const latest = proposals.at(-1)
  const pendingIsMine = pending?.autorUsuarioId === currentUserId
  const isCounteroffer = Boolean(pending && proposals.some((proposal) => proposal.id !== pending.id))
  const composeLabel = pending ? 'Fazer contraproposta' : proposals.length ? 'Fazer nova proposta' : 'Fazer proposta'
  const accepted = [...proposals].reverse().find((proposal) => proposal.status === 'aceita')
  const paid = accepted ? paidProposalIds.includes(accepted.id) : false

  return (
    <section className="proposal-negotiation" aria-labelledby="proposal-negotiation-title">
      <header className="proposal-negotiation-heading">
        <DashboardArtwork src={fundingArt} size={42} className="proposal-negotiation-art" />
        <div><p>Negociação</p><h2 id="proposal-negotiation-title">Proposta de investimento</h2></div>
        {pending && <span className="proposal-pending-badge"><Clock3 size={13} aria-hidden="true" />Aguardando resposta</span>}
        {!pending && !composerOpen && (
          <div className="proposal-new-action"><button className="button button-outline button-compact" type="button" disabled={busy} onClick={onOpenComposer}><Plus size={17} aria-hidden="true" />{composeLabel}</button></div>
        )}
      </header>
      {latest ? (
        <article className="proposal-current" data-status={latest.status}>
          <div className="proposal-current-heading">
            <div>
              <span>{pending ? (isCounteroffer ? 'Contraproposta' : pendingIsMine ? 'Proposta enviada' : 'Proposta em análise') : 'Última proposta'}</span>
              <strong>{latest.autorUsuarioId === currentUserId ? 'Enviada por você' : `Enviada por ${latest.autorNome}`}</strong>
            </div>
            <div className="proposal-current-date">
              {latest.status !== 'pendente' && <span>{proposalStatusLabels[latest.status]}</span>}
              <time dateTime={latest.criadaEm}>{formatDateTime(latest.criadaEm)}</time>
            </div>
          </div>
          <p className="proposal-current-amount">{formatCurrency(latest.valor)}</p>
          {latest.mensagem && <p className="proposal-current-message">{latest.mensagem}</p>}
          {pending && (
            <div className="proposal-current-actions">
              {pendingIsMine ? (
                <>
                  <span className="proposal-waiting-copy">A outra parte precisa responder antes de uma nova proposta.</span>
                  <button className="button button-ghost button-compact" type="button" disabled={busy} onClick={() => onChange(pending, 'cancelada')}><X size={15} aria-hidden="true" />Cancelar proposta</button>
                </>
              ) : (
                <>
                  <button className="button button-outline button-compact" type="button" disabled={busy} onClick={onOpenComposer}><Plus size={15} aria-hidden="true" />Fazer contraproposta</button>
                  <button className="button conversation-primary button-compact" type="button" disabled={busy} onClick={() => onChange(pending, 'aceita')}><Check size={15} aria-hidden="true" />Aceitar</button>
                </>
              )}
            </div>
          )}
        </article>
      ) : (
        <div className="proposal-empty-state">
          <CircleDollarSign size={22} aria-hidden="true" />
          <div><strong>Nenhuma proposta formal ainda</strong><span>Envie uma proposta para iniciar a negociação.</span></div>
        </div>
      )}
      {composerOpen && (
        <form className="proposal-counter-form" onSubmit={onSubmit}>
          <div className="proposal-counter-form-heading">
            <strong>{pending ? 'Nova contraproposta' : 'Nova proposta'}</strong>
            <button type="button" onClick={onCloseComposer} disabled={busy} aria-label="Fechar formulário de proposta"><X size={17} aria-hidden="true" /></button>
          </div>
          <label>Valor da proposta
            <span><span aria-hidden="true">R$</span><input type="number" min={1000} step={1000} value={value} onChange={(event) => onValue(event.target.value)} placeholder="Ex.: 100.000" /></span>
          </label>
          <label>Contexto opcional<textarea maxLength={500} rows={2} value={message} onChange={(event) => onMessage(event.target.value)} placeholder="Condições, prazo ou observações…" /></label>
          <div className="proposal-counter-actions">
            <button className="button button-ghost button-compact" type="button" onClick={onCloseComposer} disabled={busy}>Cancelar</button>
            <button className="button conversation-primary button-compact" type="submit" disabled={busy || Number(value) <= 0}><Send size={16} aria-hidden="true" />Enviar {pending ? 'contraproposta' : 'proposta'}</button>
          </div>
        </form>
      )}
      {isInvestor && accepted && (
        <section className="simulated-payment-card" data-paid={paid || undefined} aria-label="Pagamento simulado" tabIndex={-1}>
          <span className="simulated-payment-icon">{paid ? <CheckCircle2 size={22} aria-hidden="true" /> : <CreditCard size={22} aria-hidden="true" />}</span>
          <div>
            <strong>{paid ? 'Pagamento simulado confirmado' : 'Aporte da proposta aceita'}</strong>
            {paid ? <p>Aporte marcado como pago neste dispositivo.</p> : <p>{formatCurrency(accepted.valor)} · Ambiente de demonstração</p>}
          </div>
          {!paid && <button className="button conversation-primary button-compact" type="button" aria-haspopup="dialog" onClick={() => onOpenPayment(accepted)}>Simular pagamento</button>}
        </section>
      )}
    </section>
  )
}

const paymentMethods = [
  { id: 'pix', label: 'Pix', description: 'Código de demonstração', icon: QrCode },
  { id: 'card', label: 'Cartão de crédito', description: 'Cartão de teste •••• 4242', icon: CreditCard },
] as const

function PaymentSimulationModal({ proposal, startupName, onClose, onComplete }: { proposal: ProposalData; startupName?: string; onClose: () => void; onComplete: () => void }) {
  const [method, setMethod] = useState<'pix' | 'card'>('pix')
  const [completed, setCompleted] = useState(false)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const doneRef = useRef<HTMLButtonElement>(null)

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    const trigger = document.activeElement
    dialog?.showModal()
    closeRef.current?.focus({ preventScroll: true })
    return () => {
      dialog?.close()
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true })
      else document.querySelector<HTMLElement>('.simulated-payment-card[data-paid]')?.focus({ preventScroll: true })
    }
  }, [])

  useEffect(() => {
    if (completed) doneRef.current?.focus()
  }, [completed])

  const confirm = () => { onComplete(); setCompleted(true) }
  const total = formatCurrency(proposal.valor)
  const MethodIcon = method === 'pix' ? QrCode : CreditCard

  return createPortal(
    <dialog
      ref={dialogRef}
      className="payment-checkout"
      aria-labelledby="payment-simulation-title"
      aria-describedby={completed ? 'payment-simulation-result' : 'payment-simulation-disclaimer'}
      onCancel={(event) => {
        event.preventDefault()
        if (!completed) onClose()
      }}
      onMouseDown={(event) => { if (event.target === event.currentTarget && !completed) onClose() }}
    >
      <div className="payment-checkout-content">
        <button ref={closeRef} className="payment-checkout-close" type="button" onClick={onClose} aria-label="Fechar pagamento simulado"><X size={20} aria-hidden="true" /></button>
        {completed ? (
          <div className="payment-success">
            <span className="payment-success-icon"><CheckCircle2 size={30} aria-hidden="true" /></span>
            <div role="status">
              <h2 id="payment-simulation-title">Pagamento simulado confirmado</h2>
              <p id="payment-simulation-result">O aporte de <strong>{total}</strong> foi marcado como pago apenas nesta demonstração.</p>
            </div>
            <button ref={doneRef} className="button conversation-primary" type="button" onClick={onClose}>Concluir</button>
          </div>
        ) : (
          <>
            <header className="payment-checkout-header">
              <span className="payment-demo-label"><FlaskConical size={14} aria-hidden="true" />Ambiente de demonstração</span>
              <h2 id="payment-simulation-title">Simular pagamento</h2>
            </header>
            <section className="payment-checkout-summary" aria-labelledby="payment-summary-title">
              <DashboardArtwork src={fundingArt} size={42} className="payment-summary-art" />
              <div><h3 id="payment-summary-title">Aporte de investimento</h3><p>{startupName || 'Proposta aceita'}</p></div>
              <div className="payment-checkout-total"><span>Total simulado</span><strong>{total}</strong></div>
            </section>
            <fieldset className="payment-methods">
              <legend>Método de pagamento</legend>
              <div className="payment-methods-grid">
                {paymentMethods.map(({ id, label, description, icon: Icon }) => (
                  <label className="payment-method" key={id}>
                    <Icon size={21} aria-hidden="true" />
                    <input type="radio" name="simulated-payment-method" value={id} checked={method === id} onChange={() => setMethod(id)} />
                    <span><strong>{label}</strong><small>{description}</small></span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="payment-simulation-detail">
              <MethodIcon size={19} aria-hidden="true" />
              {method === 'pix'
                ? <div><strong>Pix de demonstração</strong><p>Código fictício disponível para confirmação.</p></div>
                : <div><strong>Cartão de demonstração</strong><p>Nenhum dado de cartão será solicitado ou enviado.</p></div>}
            </div>
            <p className="payment-simulation-disclaimer" id="payment-simulation-disclaimer">
              <ShieldCheck size={17} aria-hidden="true" />
              <span>Esta etapa não realiza transações, não armazena dados financeiros e não possui integração com instituições de pagamento.</span>
            </p>
            <div className="payment-simulation-actions">
              <button className="button button-ghost" type="button" onClick={onClose}>Cancelar</button>
              <button className="button conversation-primary" type="button" onClick={confirm}><Check size={17} aria-hidden="true" />Confirmar pagamento simulado</button>
            </div>
          </>
        )}
      </div>
    </dialog>,
    document.body,
  )
}

function Avatar({ imagem, tipo, large = false }: { imagem: string | null; tipo: 'startup' | 'investidor'; large?: boolean }) {
  const fallback = tipo === 'investidor' ? genericInvestorImage : genericStartupImage
  return (
    <span className={`conversation-avatar${large ? ' conversation-avatar-large' : ''}`} aria-hidden="true">
      <img src={imagem || fallback} alt="" onError={(event) => {
        if (event.currentTarget.getAttribute('src') !== fallback) event.currentTarget.src = fallback
      }} />
    </span>
  )
}

function formatCurrency(value: number) { return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(value) }
function formatDateTime(value: string) { return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(value)) }
const simulatedPaymentsKey = (userId?: string) => `altura:simulated-paid-proposals:${userId ?? 'anonymous'}`
function readSimulatedPayments(userId?: string): number[] {
  try {
    const stored = JSON.parse(window.localStorage.getItem(simulatedPaymentsKey(userId)) ?? '[]')
    return Array.isArray(stored) ? stored.filter((id): id is number => typeof id === 'number') : []
  } catch { return [] }
}
function counterpartSubtitle(connection: ConnectionData) {
  const { tipo, tipoInvestidor, nomeResponsavel } = connection.contraparte
  if (tipo === 'investidor') return tipoInvestidor || 'Investidor'
  return nomeResponsavel ? `Startup · ${nomeResponsavel}` : 'Startup'
}

