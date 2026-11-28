import {
  ArrowLeft,
  ImagePlus,
  LoaderCircle,
  LogOut,
  MessageCircle,
  Search,
  Send,
  Youtube,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { signOut } from '../auth/authApi'
import { useAuth } from '../auth/useAuth'
import {
  alternarCurtida,
  carregarFeed,
  comentarPostagem,
  criarPostagem,
  type FeedPost,
  type PostCategory,
} from '../lib/feedApi'
import { traduzirErroApi } from '../lib/apiErrors'
import { useErrorToast } from './ToastProvider'
import {
  carregarPerfilInvestidor,
  carregarPerfilStartup,
} from '../lib/perfilApi'
import tractionArt from '../assets/quick-actions/traction.svg?no-inline'
import fundingArt from '../assets/quick-actions/funding.svg?no-inline'
import peopleArt from '../assets/quick-actions/conversations.svg?no-inline'
import summaryArt from '../assets/intelligence/summary.svg?no-inline'
import financeArt from '../assets/intelligence/finance.svg?no-inline'
import metricArt from '../assets/intelligence/growth.svg?no-inline'
import { comprimirImagemFeed } from '../utils/imagemFeed'
import { extrairIdYoutube } from '../utils/videos'
import { Brand } from './Brand'
import { DashboardArtwork } from './DashboardArtwork'
import { DashboardNavMenu } from './DashboardNavMenu'
import { FeedAvatar, FeedCategoryArtwork, FeedPostCard } from './FeedPostCard'
import { feedPostCategoryLabels } from './feedPostCategoryLabels'
import { InvestorDetailsModal } from './InvestorDetailsModal'
import { OptionalFieldLabel } from './OptionalFieldLabel'
import { ThemeToggle } from './ThemeToggle'
import './FeedPage.css'

interface FeedPageProps { onBack: () => void; onOpenStartup: (startupUserId: string) => void }

const categories: Array<{ value: PostCategory; label: string }> = [
  { value: 'atualizacao', label: 'Atualização' },
  { value: 'conquista', label: 'Conquista' },
  { value: 'rodada', label: 'Rodada' },
  { value: 'insight', label: 'Insight' },
]
export function FeedPage({ onBack, onOpenStartup }: FeedPageProps) {
  const { usuario } = useAuth()
  const [posts, setPosts] = useState<FeedPost[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [conteudo, setConteudo] = useState('')
  const [categoria, setCategoria] = useState<PostCategory>('atualizacao')
  const [metricaRotulo, setMetricaRotulo] = useState('')
  const [metricaValor, setMetricaValor] = useState('')
  const [publishing, setPublishing] = useState(false)
  const [actionError, setActionError] = useState('')
  const [openComments, setOpenComments] = useState<number | null>(null)
  const [investorProfileUserId, setInvestorProfileUserId] = useState<string | null>(null)
  const [commentInputs, setCommentInputs] = useState<Record<number, string>>({})
  const [busyPost, setBusyPost] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [profile, setProfile] = useState<{ userId: string; nome: string; imagem: string | null } | null>(null)
  const [imagemPost, setImagemPost] = useState<File | null>(null)
  const [imagemPreview, setImagemPreview] = useState('')
  const [processandoImagem, setProcessandoImagem] = useState(false)
  const [youtubeAberto, setYoutubeAberto] = useState(false)
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [mediaError, setMediaError] = useState('')
  const isInvestor = usuario?.tipo === 'investidor'
  const currentProfile = profile?.userId === usuario?.id ? profile : null
  const nomePerfil = currentProfile?.nome || usuario?.nome
  const imagemPerfil = currentProfile?.imagem ?? null
  const youtubeVideoId = useMemo(() => extrairIdYoutube(youtubeUrl), [youtubeUrl])
  useErrorToast(actionError)
  useErrorToast(mediaError)
  useErrorToast(loadError)

  const visiblePosts = useMemo(() => {
    const query = normalizeSearch(searchQuery)
    if (!isInvestor || !query) return posts
    return posts.filter((post) => normalizeSearch([
      post.autorNome,
      post.autorDescricao,
      post.conteudo,
      feedPostCategoryLabels[post.categoria],
      post.metricaRotulo,
      post.metricaValor,
    ].filter(Boolean).join(' ')).includes(query))
  }, [isInvestor, posts, searchQuery])

  useEffect(() => {
    let active = true
    void carregarFeed(50).then((data) => {
      if (active) setPosts(data)
    }).catch((error) => {
      if (active) setLoadError(traduzirErroApi(error))
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [])

  useEffect(() => {
    const userId = usuario?.id
    if (!userId) return
    let active = true
    const carregar = usuario.tipo === 'startup' ? carregarPerfilStartup : carregarPerfilInvestidor
    void carregar(userId).then((perfil) => {
      if (active && perfil) {
        setProfile({ userId, nome: 'nomeStartup' in perfil ? perfil.nomeStartup : perfil.nome, imagem: perfil.imagemPerfil })
      }
    }).catch(() => undefined)
    return () => { active = false }
  }, [usuario?.id, usuario?.tipo])

  useEffect(() => () => {
    if (imagemPreview) URL.revokeObjectURL(imagemPreview)
  }, [imagemPreview])

  const selecionarImagem = async (arquivo?: File) => {
    if (!arquivo || processandoImagem) return
    setProcessandoImagem(true)
    setMediaError('')
    try {
      const processada = await comprimirImagemFeed(arquivo)
      setImagemPost(processada.arquivo)
      setImagemPreview(URL.createObjectURL(processada.arquivo))
      setYoutubeUrl('')
      setYoutubeAberto(false)
    } catch (error) {
      setMediaError(error instanceof Error ? error.message : 'Não foi possível processar a imagem.')
    } finally {
      setProcessandoImagem(false)
    }
  }

  const removerImagem = () => {
    setImagemPost(null)
    setImagemPreview('')
  }

  const publicar = async (event: FormEvent) => {
    event.preventDefault()
    if (!conteudo.trim() || publishing) return
    if (youtubeUrl.trim() && !youtubeVideoId) {
      setMediaError('Informe uma URL válida do YouTube.')
      return
    }
    setPublishing(true)
    setActionError('')
    setMediaError('')
    try {
      const post = await criarPostagem({
        conteudo: conteudo.trim(),
        categoria,
        metricaRotulo: metricaRotulo.trim() || undefined,
        metricaValor: metricaValor.trim() || undefined,
        youtubeVideoId: youtubeVideoId ?? undefined,
      }, imagemPost)
      setPosts((current) => [post, ...current])
      setConteudo('')
      setMetricaRotulo('')
      setMetricaValor('')
      removerImagem()
      setYoutubeUrl('')
      setYoutubeAberto(false)
    } catch (error) {
      setActionError(traduzirErroApi(error))
    } finally {
      setPublishing(false)
    }
  }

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
    const text = commentInputs[postId]?.trim()
    if (!text || busyPost === postId) return
    setBusyPost(postId)
    setActionError('')
    try {
      const comment = await comentarPostagem(postId, text)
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

  return <main id="conteudo" className="dashboard-shell feed-page">
    <header className="dashboard-header feed-nav">
      <div className="dashboard-header-content">
        <div className="dashboard-brand">
          <DashboardNavMenu />
          <Brand />
        </div>
        <div className="dashboard-actions">
          <ThemeToggle />
          <button className="button button-ghost button-compact" type="button" onClick={onBack}><ArrowLeft size={17} aria-hidden="true" /><span>Painel</span></button>
          <button className="button button-outline button-compact" type="button" onClick={() => void signOut()}><LogOut size={17} aria-hidden="true" /><span>Sair</span></button>
        </div>
      </div>
    </header>

    <div className="dashboard-content feed-content">
      <header className="feed-hero">
        <DashboardArtwork src={tractionArt} size={60} className="feed-art feed-hero-art" />
        <div><h1>Feed de tração</h1><p>Acompanhe a evolução das startups da rede, dos primeiros clientes à captação.</p></div>
        {usuario?.demo && <span className="feed-demo">Conta de demonstração</span>}
      </header>
      <aside className="feed-profile-card">
        <div className="feed-profile-accent" />
        <FeedAvatar nome={nomePerfil} imagem={imagemPerfil} tipo={usuario?.tipo} large />
        <p className="kicker">Seu perfil</p>
        <h2>{nomePerfil}</h2>
        <span className={`feed-role feed-role-${usuario?.tipo}`}>{usuario?.tipo === 'startup' ? 'Startup' : 'Investidor'}</span>
        <p>{isInvestor
          ? 'Encontre startups em tração e acompanhe seus sinais de crescimento.'
          : 'Compartilhe sinais reais, aprendizados e oportunidades com a rede.'}</p>
        <a className="button button-outline button-compact" href="/editar-perfil">Editar perfil</a>
      </aside>

      <section className="feed-main" aria-label="Publicações da rede">
        {isInvestor ? <section className="feed-search-panel" aria-labelledby="feed-search-title">
          <div className="feed-search-heading">
            <div className="feed-search-icon"><Search size={20} aria-hidden="true" /></div>
            <div><p className="kicker">Descubra oportunidades</p><h2 id="feed-search-title">Buscar startups no feed</h2></div>
          </div>
          <label className="feed-search-input">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Busque por startup, segmento, métrica ou conteúdo…"
              aria-label="Buscar startups no feed"
            />
            {searchQuery && <button type="button" onClick={() => setSearchQuery('')} aria-label="Limpar busca"><X size={17} /></button>}
          </label>
          <p className="feed-search-summary">{searchQuery
            ? `${visiblePosts.length} resultado${visiblePosts.length === 1 ? '' : 's'} encontrado${visiblePosts.length === 1 ? '' : 's'}`
            : 'Pesquise sinais de tração, rodadas, segmentos e nomes de startups.'}</p>
        </section> : <form className="feed-composer" onSubmit={publicar}>
          <div className="feed-composer-heading">
            <FeedAvatar nome={nomePerfil} imagem={imagemPerfil} tipo={usuario?.tipo} />
            <div><h2>O que está avançando?</h2><p>Compartilhe um marco recente com a rede.</p></div>
          </div>
          <div className="feed-category-list" aria-label="Categoria da publicação">
            {categories.map(({ value, label }) => <button key={value} type="button" className={categoria === value ? 'is-active' : ''} aria-pressed={categoria === value} onClick={() => setCategoria(value)}><FeedCategoryArtwork category={value} size={24} />{label}</button>)}
          </div>
          <textarea aria-label="Conteúdo da publicação" maxLength={1500} rows={4} value={conteudo} onChange={(event) => setConteudo(event.target.value)} placeholder="Compartilhe uma evidência de tração, um marco de crescimento ou a abertura de uma rodada…" />
          <div className="feed-media-toolbar" aria-label="Mídia da publicação">
            <label className={imagemPost ? 'is-active' : ''}>
              {processandoImagem ? <LoaderCircle className="feed-spin" size={17} /> : <ImagePlus size={17} />}
              {processandoImagem ? 'Comprimindo…' : 'Adicionar imagem'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={processandoImagem || publishing}
                onChange={(event) => {
                  void selecionarImagem(event.target.files?.[0])
                  event.currentTarget.value = ''
                }}
              />
            </label>
            <button
              type="button"
              className={youtubeAberto ? 'is-active' : ''}
              onClick={() => {
                setYoutubeAberto((value) => !value)
                removerImagem()
                setMediaError('')
              }}
            ><Youtube size={18} />Adicionar vídeo</button>
            <span>1 imagem ou 1 vídeo</span>
          </div>
          {imagemPreview && <div className="feed-media-preview feed-image-preview">
            <img src={imagemPreview} alt="Prévia da imagem da publicação" />
            <div><span>Imagem comprimida</span><small>{formatarBytes(imagemPost?.size ?? 0)} · WebP</small></div>
            <button type="button" onClick={removerImagem} aria-label="Remover imagem"><X size={18} /></button>
          </div>}
          {youtubeAberto && <div className="feed-youtube-field">
            <label htmlFor="feed-youtube-url">URL do vídeo no YouTube</label>
            <div><Youtube size={18} /><input id="feed-youtube-url" type="url" value={youtubeUrl} onChange={(event) => { setYoutubeUrl(event.target.value); setMediaError('') }} placeholder="https://www.youtube.com/watch?v=…" /></div>
            {youtubeUrl.trim() && !youtubeVideoId && <small>Use uma URL válida de youtube.com ou youtu.be.</small>}
          </div>}
          <section className="feed-metric-panel" aria-labelledby="feed-metric-title">
            <div className="feed-metric-heading"><DashboardArtwork src={metricArt} size={26} className="feed-art" /><h3 id="feed-metric-title">Métrica em destaque</h3><OptionalFieldLabel /></div>
            <div className="feed-metric-fields">
              <label>Indicador<input maxLength={40} value={metricaRotulo} onChange={(event) => setMetricaRotulo(event.target.value)} placeholder="Ex.: MRR" /></label>
              <label>Valor<input maxLength={80} value={metricaValor} onChange={(event) => setMetricaValor(event.target.value)} placeholder="Ex.: R$ 120 mil · +18% MoM" /></label>
            </div>
          </section>
          <div className="feed-composer-footer"><span>{conteudo.length.toLocaleString('pt-BR')} / 1.500</span><button className="button button-navy button-compact" type="submit" disabled={!conteudo.trim() || publishing}>{publishing ? <LoaderCircle className="feed-spin" size={17} aria-hidden="true" /> : <Send size={17} aria-hidden="true" />}{publishing ? 'Publicando…' : 'Publicar'}</button></div>
        </form>}

        {loading ? <FeedSkeleton />
          : loadError ? <FeedStatus icon={<MessageCircle size={30} />} title="Não foi possível carregar o feed" text={loadError} />
          : posts.length === 0 ? <FeedStatus icon={<DashboardArtwork src={tractionArt} size={48} className="feed-art" />} title="Nenhuma atualização ainda" text="As publicações das startups em tração aparecerão aqui." />
          : visiblePosts.length === 0 ? <FeedStatus icon={<Search size={30} />} title="Nenhum resultado encontrado" text="Tente buscar por outro nome, segmento, métrica ou palavra-chave." />
          : <div className="feed-stream">{visiblePosts.map((post) => <FeedPostCard
            key={post.id}
            post={post}
            linkAuthor
            busy={busyPost === post.id}
            commentsOpen={openComments === post.id}
            commentInput={commentInputs[post.id] ?? ''}
            onLike={() => void curtir(post.id)}
            onToggleComments={() => setOpenComments(openComments === post.id ? null : post.id)}
            onCommentInput={(value) => setCommentInputs((current) => ({ ...current, [post.id]: value }))}
            onComment={() => void comentar(post.id)}
            onOpenInvestor={setInvestorProfileUserId}
            onDeleted={(postId) => setPosts((current) => current.filter((item) => item.id !== postId))}
            onOpenProfile={isInvestor ? () => onOpenStartup(post.autorId) : undefined}
          />)}</div>}
      </section>

      <aside className="feed-guidance-card">
        <h2>{isInvestor ? 'Encontre bons sinais' : 'O que ganha atenção'}</h2>
        <p>{isInvestor ? 'Use a busca para comparar sinais recentes de crescimento e captação.' : 'Contexto e números recentes ajudam investidores a acompanhar sua evolução.'}</p>
        <ul role="list">
          {isInvestor && <GuidanceItem artwork={summaryArt}>Nome e segmento</GuidanceItem>}
          <GuidanceItem artwork={financeArt}>Receita e MRR</GuidanceItem>
          <GuidanceItem artwork={metricArt}>Crescimento mensal</GuidanceItem>
          {!isInvestor && <GuidanceItem artwork={peopleArt}>Clientes e pilotos</GuidanceItem>}
          <GuidanceItem artwork={fundingArt}>{isInvestor ? 'Rodadas abertas' : 'Abertura de rodada'}</GuidanceItem>
        </ul>
      </aside>
    </div>
    {investorProfileUserId && <InvestorDetailsModal investorUserId={investorProfileUserId} onClose={() => setInvestorProfileUserId(null)} />}
  </main>
}

function GuidanceItem({ artwork, children }: { artwork: string; children: string }) {
  return <li><DashboardArtwork src={artwork} size={30} className="feed-art" /><span>{children}</span></li>
}

function FeedSkeleton() {
  return <div className="feed-status feed-skeleton" role="status">
    <span className="sr-only">Carregando o feed…</span>
    <div aria-hidden="true"><span className="feed-skeleton-avatar" /><div><span /><span /></div></div>
    <span aria-hidden="true" /><span aria-hidden="true" />
  </div>
}

function FeedStatus({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return <div className="feed-status">{icon}<h2>{title}</h2><p>{text}</p></div>
}

function normalizeSearch(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}

function formatarBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  return `${(bytes / 1024).toFixed(0)} KB`
}
