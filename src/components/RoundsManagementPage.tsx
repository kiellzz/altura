import { ArrowLeft, CalendarDays, Check, CircleDollarSign, CircleStop, Edit3, LoaderCircle, LockKeyhole, RotateCcw, Rocket, Target, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import funding from '../assets/quick-actions/funding.svg?no-inline'
import equity from '../assets/rounds-management/equity.svg?no-inline'
import proposals from '../assets/rounds-management/proposals.svg?no-inline'
import calendar from '../assets/rounds-management/calendar.svg?no-inline'
import { useAuth } from '../auth/useAuth'
import { traduzirErroApi } from '../lib/apiErrors'
import { atualizarRodada, atualizarStatusRodada, carregarMinhasRodadas, type ManagedRoundData, type RoundInput, type RoundStatus } from '../lib/roundApi'
import { subscribeRealtime } from '../lib/realtime'
import { Brand } from './Brand'
import { DashboardArtwork } from './DashboardArtwork'
import { DashboardNavMenu } from './DashboardNavMenu'
import { InfoTooltip } from './InfoTooltip'
import { ThemeToggle } from './ThemeToggle'
import { useToast } from './ToastProvider'
import './RoundsManagementPage.css'

interface Props { onBack: () => void }
type RoundDialogState =
  | { kind: 'edit'; id: number; form: RoundInput }
  | { kind: 'status'; id: number; status: 'aberta' | 'encerrada' }

const statusLabel: Record<RoundStatus, string> = {
  aberta: 'Aberta',
  encerrada: 'Encerrada',
  cancelada: 'Cancelada',
}

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0, maximumFractionDigits: 2 })
const percentage = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 })
const dates = new Intl.DateTimeFormat('pt-BR')
const formatDate = (value: string) => dates.format(new Date(`${value}T00:00:00`))

export function RoundsManagementPage({ onBack }: Props) {
  const { usuario } = useAuth()
  const [rounds, setRounds] = useState<ManagedRoundData[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [dialog, setDialog] = useState<RoundDialogState | null>(null)
  const [dialogError, setDialogError] = useState('')
  const { showError } = useToast()

  const load = async () => {
    try { setRounds(await carregarMinhasRodadas()) }
    catch (cause) { showError(traduzirErroApi(cause)) }
    finally { setLoading(false) }
  }

  useEffect(() => { void load() }, [])
  useEffect(() => subscribeRealtime((event) => {
    if (event.type === 'round.changed' || event.type === 'proposal.changed') void load()
  }), [])

  if (usuario?.tipo !== 'startup') return <main id="conteudo" className="dashboard-shell"><div className="dashboard-content"><div className="access-denied"><Rocket size={46} /><h3>Área exclusiva para startups</h3><button className="button button-outline" onClick={onBack}>Voltar</button></div></div></main>

  const openDialog = (next: RoundDialogState) => {
    if (usuario.demo || busy) return
    setDialogError('')
    setDialog(next)
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!dialog || busy || usuario.demo) return
    setBusy(true)
    setDialogError('')
    try {
      const saved = dialog.kind === 'edit'
        ? await atualizarRodada(dialog.id, dialog.form)
        : await atualizarStatusRodada(dialog.id, dialog.status)
      setRounds((items) => items.map((item) => item.id === saved.id ? saved : item))
      setDialog(null)
    } catch (cause) {
      setDialogError(traduzirErroApi(cause))
    } finally {
      setBusy(false)
    }
  }

  const round = rounds[0]
  return (
    <main id="conteudo" className="dashboard-shell">
      <header className="dashboard-header rounds-management-nav">
        <div className="dashboard-header-content">
          <div className="dashboard-brand"><DashboardNavMenu /><Brand /></div>
          <div className="dashboard-actions">
            <ThemeToggle />
            <button className="button button-ghost button-compact" type="button" onClick={onBack}>
              <ArrowLeft size={17} aria-hidden="true" />Painel
            </button>
          </div>
        </div>
      </header>

      <div className="dashboard-content rounds-management">
        <header className="rounds-management-hero">
          <DashboardArtwork src={funding} size={68} className="rounds-management-hero-art" />
          <div className="rounds-management-intro">
            <h1>Gerenciar rodada</h1>
            <p>Acompanhe o progresso da captação e gerencie os termos da sua rodada.</p>
            {usuario.demo && <span className="rounds-management-demo"><LockKeyhole size={13} aria-hidden="true" />Demonstração · Somente leitura</span>}
          </div>
          {!loading && round && (
            <span className={`managed-round-status is-${round.status}`} role="status">
              <span aria-hidden="true" />{statusLabel[round.status]}
            </span>
          )}
        </header>

        {loading ? (
          <div className="activity-placeholder" role="status"><LoaderCircle className="rounds-spinner" size={26} aria-hidden="true" /><p>Carregando rodada...</p></div>
        ) : !round ? (
          <div className="activity-placeholder">
            <DashboardArtwork src={funding} size={48} className="rounds-management-hero-art" />
            <h2>Nenhuma rodada cadastrada</h2>
            <p>Cadastre sua rodada no perfil da startup para acompanhá-la aqui.</p>
          </div>
        ) : (
          <RoundCard
            round={round}
            busy={busy}
            readOnly={usuario.demo}
            onEdit={() => openDialog({
              kind: 'edit',
              id: round.id,
              form: { valorAlvo: round.valorAlvo, percentualEquityOferecido: round.percentualEquityOferecido, dataFim: round.dataFim },
            })}
            onStatus={(status) => openDialog({ kind: 'status', id: round.id, status })}
          />
        )}
      </div>

      {dialog && !usuario.demo && (
        <RoundDialog
          dialog={dialog}
          busy={busy}
          error={dialogError}
          onChange={(form) => { if (dialog.kind === 'edit') setDialog({ ...dialog, form }) }}
          onClose={() => setDialog(null)}
          onSubmit={submit}
        />
      )}
    </main>
  )
}

function RoundCard({ round, busy, readOnly, onEdit, onStatus }: {
  round: ManagedRoundData
  busy: boolean
  readOnly: boolean
  onEdit: () => void
  onStatus: (status: 'aberta' | 'encerrada') => void
}) {
  const ratio = round.valorAlvo > 0 ? round.valorCaptado / round.valorAlvo : 0
  const progress = Math.max(0, Math.min(100, ratio * 100))
  const remaining = Math.max(0, round.valorAlvo - round.valorCaptado)
  const attained = round.valorAlvo > 0 && remaining === 0
  const exceeded = attained && round.valorCaptado > round.valorAlvo
  const formattedProgress = percentage.format(Math.max(0, ratio))
  const visibleProgress = !attained && formattedProgress === '100%' ? '< 100%' : formattedProgress
  const progressLabel = exceeded ? 'Meta superada' : attained ? 'Meta atingida' : 'da meta atingida'
  const open = round.status === 'aberta'

  return (
    <div className="managed-round-grid">
      <section className="managed-round-capital" aria-labelledby="managed-round-capital-title">
        <div className="managed-round-totals">
          <div>
            <div className="managed-round-label">
              <h2 id="managed-round-capital-title">Capital captado</h2>
              <InfoTooltip label="Capital captado" text="Total confirmado na rodada. Propostas pendentes não compõem esse valor." />
            </div>
            <strong className="managed-round-amount">{currency.format(round.valorCaptado)}</strong>
          </div>
          <div className="managed-round-percent">
            <strong>{visibleProgress}</strong>
            <span>{progressLabel}</span>
          </div>
        </div>

        <div className="managed-round-progress" role="progressbar" aria-label="Progresso da captação" aria-valuenow={progress} aria-valuetext={`${visibleProgress} da meta de captação`}>
          <span style={{ width: `${progress}%` }} />
        </div>

        <dl className="managed-round-targets">
          <div>
            <dt className="managed-round-label">
              Meta da rodada
              <InfoTooltip label="Meta da rodada" text="Valor total que a startup pretende captar nesta rodada." />
            </dt>
            <dd>{currency.format(round.valorAlvo)}</dd>
          </div>
          <div>
            <dt className="managed-round-label">
              Capital restante
              <InfoTooltip label="Capital restante" text="Quanto falta captar para alcançar a meta. Fica em zero quando a meta é atingida." />
            </dt>
            <dd>{currency.format(remaining)}</dd>
          </div>
        </dl>

        <div className="managed-round-actions" role="group" aria-label="Ações da rodada">
          {open && (
            <button className="button button-navy" type="button" disabled={busy || readOnly} onClick={onEdit}>
              <Edit3 size={16} aria-hidden="true" />Editar rodada
            </button>
          )}
          <button
            className={`button ${open ? 'button-danger-ghost' : 'button-navy'}`}
            type="button"
            disabled={busy || readOnly}
            onClick={() => onStatus(open ? 'encerrada' : 'aberta')}
          >
            {open ? <CircleStop size={16} aria-hidden="true" /> : <RotateCcw size={16} aria-hidden="true" />}
            {open ? 'Encerrar rodada' : 'Reabrir rodada'}
          </button>
        </div>
      </section>

      <div className="managed-round-details">
        <section className="managed-round-detail">
          <DashboardArtwork src={equity} size={48} className="managed-round-art" />
          <div>
            <div className="managed-round-label">
              <h2>Equity oferecido</h2>
              <InfoTooltip label="Equity oferecido" text="Percentual de participação na startup disponibilizado aos investidores nesta rodada." />
            </div>
            <strong>{percentage.format(round.percentualEquityOferecido / 100)}</strong>
          </div>
        </section>

        <section className="managed-round-detail">
          <DashboardArtwork src={proposals} size={48} className="managed-round-art" />
          <div>
            <h2>Propostas recebidas</h2>
            <div className="managed-round-proposals">
              <strong>{round.propostas}</strong>
              <span className={round.propostasPendentes > 0 ? 'has-pending' : undefined}>
                {round.propostasPendentes} {round.propostasPendentes === 1 ? 'pendente' : 'pendentes'}
              </span>
            </div>
          </div>
        </section>

        <section className="managed-round-detail">
          <DashboardArtwork src={calendar} size={48} className="managed-round-art" />
          <div>
            <h2>Período da rodada</h2>
            <dl className="managed-round-dates">
              <div><dt>Abertura</dt><dd><time dateTime={round.dataInicio}>{formatDate(round.dataInicio)}</time></dd></div>
              <div>
                <dt>Encerramento previsto</dt>
                <dd>{round.dataFim ? <time dateTime={round.dataFim}>{formatDate(round.dataFim)}</time> : 'Sem data definida'}</dd>
              </div>
            </dl>
          </div>
        </section>
      </div>
    </div>
  )
}

function RoundDialog({ dialog, busy, error, onChange, onClose, onSubmit }: {
  dialog: RoundDialogState
  busy: boolean
  error: string
  onChange: (form: RoundInput) => void
  onClose: () => void
  onSubmit: (event: FormEvent) => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const initialFocus = useRef<HTMLButtonElement>(null)

  useLayoutEffect(() => {
    const node = dialogRef.current
    node?.showModal()
    initialFocus.current?.focus({ preventScroll: true })
    return () => node?.close()
  }, [])

  const editing = dialog.kind === 'edit'
  const closing = dialog.kind === 'status' && dialog.status === 'encerrada'
  const title = editing ? 'Editar rodada' : closing ? 'Encerrar rodada?' : 'Reabrir rodada?'
  const description = editing
    ? 'Os termos atualizados serão exibidos aos investidores na sua oportunidade.'
    : closing ? 'A rodada ficará encerrada e deixará de receber novas propostas.' : 'A rodada voltará a ficar aberta para receber propostas.'
  const submitLabel = editing ? 'Salvar alterações' : closing ? 'Encerrar rodada' : 'Reabrir rodada'
  const busyLabel = editing ? 'Salvando…' : closing ? 'Encerrando…' : 'Reabrindo…'
  const ActionIcon = editing ? Check : closing ? CircleStop : RotateCcw

  return createPortal(
    <dialog
      className="rounds-dialog"
      ref={dialogRef}
      aria-labelledby="rounds-dialog-title"
      aria-describedby="rounds-dialog-description"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || event.defaultPrevented) return
        event.preventDefault()
        if (!busy) onClose()
      }}
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onClose()
      }}
      onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose() }}
    >
      <div className="rounds-dialog-content">
        <header className="rounds-dialog-header">
          {editing ? <DashboardArtwork src={funding} size={50} className="rounds-dialog-art" /> : (
            <span className={`rounds-dialog-icon${closing ? ' is-danger' : ''}`}><ActionIcon size={22} aria-hidden="true" /></span>
          )}
          <button className="rounds-dialog-close" type="button" aria-label="Fechar diálogo" onClick={onClose} disabled={busy}>
            <X size={20} aria-hidden="true" />
          </button>
          <h2 id="rounds-dialog-title">{title}</h2>
          <p id="rounds-dialog-description">{description}</p>
        </header>
        <form onSubmit={onSubmit} aria-busy={busy}>
          {editing && <RoundEditorFields form={dialog.form} busy={busy} onChange={onChange} />}
          {error && <p className="rounds-dialog-error" role="alert">{error}</p>}
          <div className="rounds-dialog-actions">
            <button ref={initialFocus} className="button button-ghost" type="button" onClick={onClose} disabled={busy}>Cancelar</button>
            <button className={`button ${closing ? 'rounds-button-destructive' : 'button-navy'}`} type="submit" disabled={busy}>
              {busy ? <LoaderCircle className="rounds-spinner" size={17} aria-hidden="true" /> : <ActionIcon size={17} aria-hidden="true" />}
              {busy ? busyLabel : submitLabel}
            </button>
          </div>
        </form>
      </div>
    </dialog>,
    document.body,
  )
}

function RoundEditorFields({ form, busy, onChange }: { form: RoundInput; busy: boolean; onChange: (form: RoundInput) => void }) {
  return (
    <fieldset className="rounds-dialog-fields" disabled={busy}>
      <label htmlFor="rounds-target">Meta de captação (R$)</label>
      <div className="rounds-dialog-field">
        <CircleDollarSign size={17} aria-hidden="true" />
        <input id="rounds-target" type="number" min={1000} step={1000} value={form.valorAlvo} onChange={(event) => onChange({ ...form, valorAlvo: Number(event.target.value) })} />
      </div>
      <label htmlFor="rounds-equity">Equity oferecido (%)</label>
      <div className="rounds-dialog-field">
        <Target size={17} aria-hidden="true" />
        <input id="rounds-equity" type="number" min={0.1} max={49.9} step={0.1} value={form.percentualEquityOferecido} onChange={(event) => onChange({ ...form, percentualEquityOferecido: Number(event.target.value) })} />
      </div>
      <label htmlFor="rounds-end-date">Encerramento previsto <small>(opcional)</small></label>
      <div className="rounds-dialog-field">
        <CalendarDays size={17} aria-hidden="true" />
        <input id="rounds-end-date" type="date" min={new Date().toISOString().slice(0, 10)} value={form.dataFim ?? ''} onChange={(event) => onChange({ ...form, dataFim: event.target.value || null })} />
      </div>
      {form.dataFim && <button className="rounds-dialog-clear-date" type="button" onClick={() => onChange({ ...form, dataFim: null })}>Remover data</button>}
    </fieldset>
  )
}
