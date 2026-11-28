import { ChevronDown, LoaderCircle, LogOut, RotateCcw, Settings } from 'lucide-react'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { signOut } from '../auth/authApi'
import { useAuth } from '../auth/useAuth'
import { carregarPerfilInvestidor, carregarPerfilStartup } from '../lib/perfilApi'
import { Brand } from './Brand'
import { DashboardNavMenu } from './DashboardNavMenu'
import { ExcluirPerfilButton } from './ExcluirPerfil'
import { ThemeToggle } from './ThemeToggle'

interface WorkspaceHeaderProps {
  onExcluido: () => void
  onResetDemo: () => void
  resettingDemo: boolean
}

export function WorkspaceHeader({ onExcluido, onResetDemo, resettingDemo }: WorkspaceHeaderProps) {
  const { usuario } = useAuth()
  const isStartup = usuario?.tipo === 'startup'
  const accountType = isStartup ? 'Startup' : 'Investidor'
  const accountName = usuario?.nome.trim() || 'Minha conta'
  const [image, setImage] = useState<{ userId: string; src: string } | null>(null)
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const panelId = useId()

  useEffect(() => {
    const userId = usuario?.id
    const type = usuario?.tipo
    if (!userId || !type) return

    let current = true
    const loadProfile = type === 'startup' ? carregarPerfilStartup : carregarPerfilInvestidor
    void loadProfile(userId).then((profile) => {
      if (!current) return
      const src = profile?.imagemPerfil?.trim()
      setImage(src ? { userId, src } : null)
    }).catch(() => {
      if (current) setImage(null)
    })
    return () => { current = false }
  }, [usuario?.id, usuario?.tipo])

  useEffect(() => {
    if (!open) return
    const closeOnOutsidePress = (event: PointerEvent) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutsidePress)
    return () => document.removeEventListener('pointerdown', closeOnOutsidePress)
  }, [open])

  const closeAndFocusTrigger = () => {
    trigger.current?.focus()
    setOpen(false)
  }

  const handleAccountKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!open || !container.current?.contains(event.target as Node)) return
    if (event.key === 'Escape') {
      event.preventDefault()
      closeAndFocusTrigger()
      return
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return

    const items = Array.from(panel.current?.querySelectorAll<HTMLElement>('a[href], button:not(:disabled)') ?? [])
    if (!items.length) return
    const current = items.indexOf(event.target as HTMLElement)
    const last = items.length - 1
    let next = 0
    if (event.key === 'End') next = last
    else if (event.key === 'ArrowDown') next = current === last ? 0 : current + 1
    else if (event.key === 'ArrowUp') next = current <= 0 ? last : current - 1
    event.preventDefault()
    items[next]?.focus()
  }

  const words = usuario?.nome.trim().split(/\s+/).filter(Boolean) ?? []
  const initials = [words[0], words.length > 1 ? words[words.length - 1] : undefined]
    .map((word) => Array.from(word ?? '')[0] ?? '')
    .join('').toLocaleUpperCase('pt-BR') || 'A'
  const imageSrc = image && image.userId === usuario?.id && image.src !== failedSrc ? image.src : undefined

  return (
    <header className="dashboard-header workspace-header">
      <div className="dashboard-header-content workspace-header-content">
        <div className="dashboard-brand workspace-header-brand">
          <DashboardNavMenu />
          <Brand />
          <span className="workspace-header-context">
            {isStartup ? 'Workspace da startup' : 'Workspace do investidor'}
          </span>
        </div>

        <div className="workspace-account-actions">
          <ThemeToggle />
          <div
            className="workspace-account"
            ref={container}
            onKeyDown={handleAccountKeys}
            onBlur={(event) => {
              if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
            }}
          >
            <button
              className="workspace-account-trigger"
              type="button"
              aria-label={`Opções da conta de ${accountName} (${accountType})`}
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => setOpen((current) => !current)}
              ref={trigger}
            >
              <span className="workspace-account-avatar" aria-hidden="true">
                {imageSrc ? <img src={imageSrc} alt="" onError={() => setFailedSrc(imageSrc)} /> : initials}
              </span>
              <span className="workspace-account-identity" aria-hidden="true">
                <span className="workspace-account-name">{accountName}</span>
                <span className="workspace-account-type">{accountType}</span>
              </span>
              <ChevronDown className="workspace-account-chevron" size={16} aria-hidden="true" />
            </button>

            <div className="workspace-account-panel" id={panelId} ref={panel} inert={!open}>
              <div className="workspace-account-mobile-identity">
                <span className="workspace-account-name">{accountName}</span>
                <span className="workspace-account-type">{accountType}</span>
              </div>
              <a className="workspace-account-item" href="/editar-perfil" onClick={() => setOpen(false)}>
                <Settings size={17} aria-hidden="true" />
                <span>Editar perfil</span>
              </a>
              {usuario?.demo && (
                <button className="workspace-account-item" type="button" disabled={resettingDemo} onClick={() => {
                  trigger.current?.focus()
                  onResetDemo()
                }}>
                  {resettingDemo ? <LoaderCircle className="feed-spin" size={17} aria-hidden="true" /> : <RotateCcw size={17} aria-hidden="true" />}
                  <span>{resettingDemo ? 'Resetando...' : 'Resetar demo'}</span>
                </button>
              )}
              {usuario && !usuario.demo && (
                <ExcluirPerfilButton
                  className="workspace-account-item workspace-account-item--danger"
                  onExcluido={onExcluido}
                  onDialogOpen={closeAndFocusTrigger}
                  onDialogClose={() => trigger.current?.focus()}
                />
              )}
              <div className="workspace-account-signout">
                <button className="workspace-account-item" type="button" onClick={() => void signOut()}>
                  <LogOut size={17} aria-hidden="true" />
                  <span>Sair</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
