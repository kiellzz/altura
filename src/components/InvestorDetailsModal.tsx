import { LoaderCircle, MessageCircle, Send, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { ApiError } from '../lib/api'
import { traduzirErroApi } from '../lib/apiErrors'
import { criarConexaoInicial } from '../lib/connectionApi'
import { carregarDetalhesInvestidor, type InvestorDetailsData } from '../lib/perfilApi'
import { findProfileConnection, useProfileConnections } from '../lib/useProfileConnections'
import { useAuth } from '../auth/useAuth'
import { InvestorLinkedInLink, InvestorProfileDetails } from './InvestorProfileDetails'
import { useErrorToast } from './ToastProvider'

export function InvestorDetailsModal({ investorUserId, onClose }: { investorUserId: string; onClose: () => void }) {
  const { usuario } = useAuth()
  const [investor, setInvestor] = useState<InvestorDetailsData | null>(null)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [composing, setComposing] = useState(false)
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const submission = useRef(false)
  const canNegotiate = usuario?.tipo === 'startup'
  const { connections, status, refresh, saveConnection } = useProfileConnections(canNegotiate ? usuario.id : undefined)
  const connection = findProfileConnection(connections, investorUserId)
  const canStart = canNegotiate && status === 'ready' && !connection
  const showComposer = composing && !connection
  useErrorToast(error)
  useErrorToast(actionError)

  useEffect(() => {
    let active = true
    void carregarDetalhesInvestidor(investorUserId)
      .then((data) => {
        if (!active) return
        setInvestor(data)
        setMessage(buildHelloMessage(data))
      })
      .catch((requestError) => { if (active) setError(traduzirErroApi(requestError)) })
    return () => { active = false }
  }, [investorUserId])

  useEffect(() => {
    if (connection) setComposing(false)
  }, [connection])

  const startNegotiation = () => {
    if (!canStart || submission.current) return
    setActionError('')
    setComposing(true)
  }

  const sendHello = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submission.current || !canStart || message.trim().length < 10) return
    submission.current = true
    setSending(true)
    setActionError('')
    try {
      saveConnection(await criarConexaoInicial(investorUserId, message.trim()))
      setComposing(false)
    } catch (requestError) {
      setActionError(traduzirErroApi(requestError))
      if (requestError instanceof ApiError && requestError.status === 409) void refresh()
    } finally {
      submission.current = false
      setSending(false)
    }
  }

  return createPortal(<div className="details-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section className="details-modal investor-details-modal" role="dialog" aria-modal="true" aria-labelledby="investor-details-title">
      <button className="details-modal-close" type="button" onClick={onClose} aria-label="Fechar perfil"><X size={20} /></button>
      {!investor && !error ? <div className="investor-details-status"><LoaderCircle className="feed-spin" size={30} /><p>Carregando perfil do investidor…</p></div>
        : error || !investor ? <div className="investor-details-status"><p>{error || 'Perfil indisponível.'}</p></div>
        : <>
          <InvestorProfileDetails investor={investor} titleId="investor-details-title" />
          {showComposer && <form className="investor-hello-composer" onSubmit={sendHello}>
            <p className="kicker">Primeiro contato</p>
            <h3>Apresente sua startup</h3>
            <p>Escreva uma mensagem curta para abrir a conversa. O investidor poderá aceitar ou recusar sua solicitação.</p>
            <textarea rows={5} maxLength={500} value={message} onChange={(event) => setMessage(event.target.value)} aria-label="Mensagem para o investidor" />
            <small className="proposal-counter">{message.length}/500</small>
            <div className="proposal-actions">
              <button className="button button-outline" type="button" onClick={() => setComposing(false)}>Cancelar</button>
              <button className="button button-navy" type="submit" disabled={sending || !canStart || message.trim().length < 10}>{sending ? <LoaderCircle className="feed-spin" size={17} /> : <Send size={17} />}Enviar solicitação</button>
            </div>
          </form>}
          <div className="details-modal-actions investor-linkedin-actions">
            {canNegotiate && status === 'loading' ? (
              <button className="button button-outline" type="button" disabled><LoaderCircle className="feed-spin" size={17} aria-hidden="true" />Verificando conexão…</button>
            ) : canNegotiate && status === 'error' ? (
              <button className="button button-outline" type="button" onClick={() => void refresh()}>Verificar conexão novamente</button>
            ) : connection?.status !== 'aceito' && !showComposer && (
              <button className="button button-navy investor-negotiation-button" type="button" disabled={!canStart || sending} onClick={startNegotiation} title={!canNegotiate ? 'Disponível para startups' : undefined}>
                <MessageCircle size={17} aria-hidden="true" />
                {connection?.status === 'pendente'
                  ? connection.solicitanteUsuarioId === usuario?.id ? 'Solicitação enviada' : 'Solicitação recebida'
                  : connection?.status === 'recusado' ? 'Conexão recusada' : 'Iniciar negociação'}
              </button>
            )}
            <InvestorLinkedInLink url={investor.linkedinUrl} />
          </div>
        </>}
    </section>
  </div>, document.body)
}

function buildHelloMessage(investor: InvestorDetailsData) {
  const focus = investor.segmentos.slice(0, 2).join(' e ')
  return focus
    ? `Olá, ${investor.nome}! Vi que você acompanha oportunidades em ${focus}. Nossa startup está em um momento de captação e acredito que podemos chegar a um acordo. Gostaria de apresentar melhor o projeto e entender se faz sentido conversarmos.`
    : `Olá, ${investor.nome}! Conheci seu perfil e acredito que podemos chegar a um acordo. Gostaria de apresentar melhor o projeto e entender se faz sentido conversarmos.`
}
