import { Building2, Heart, MessageCircle, Send, Trash2 } from 'lucide-react'
import { useState } from 'react'
import genericInvestorImage from '../assets/generic_Investor.png'
import genericStartupImage from '../assets/generic_Startup.png'
import achievementArt from '../assets/feed-achievement.svg?no-inline'
import metricArt from '../assets/intelligence/growth.svg?no-inline'
import summaryArt from '../assets/intelligence/summary.svg?no-inline'
import fundingArt from '../assets/quick-actions/funding.svg?no-inline'
import intelligenceArt from '../assets/quick-actions/intelligence.svg?no-inline'
import { traduzirErroApi } from '../lib/apiErrors'
import { excluirPostagem, type FeedPost, type PostCategory } from '../lib/feedApi'
import { DashboardArtwork } from './DashboardArtwork'
import { useToast } from './ToastProvider'
import { ZoomableImage } from './ZoomableImage'
import { feedPostCategoryLabels } from './feedPostCategoryLabels'
import './FeedPostCard.css'

const categoryArtwork = { atualizacao: summaryArt, conquista: achievementArt, rodada: fundingArt, insight: intelligenceArt }

interface FeedPostCardProps {
  post: FeedPost
  id?: string
  highlighted?: boolean
  linkAuthor?: boolean
  busy: boolean
  commentsOpen: boolean
  commentInput: string
  onLike: () => void
  onToggleComments: () => void
  onCommentInput: (value: string) => void
  onComment: () => void
  onOpenInvestor: (authorId: string) => void
  onDeleted: (postId: number) => void
  onOpenProfile?: () => void
}

export function FeedPostCard({
  post, id, highlighted, linkAuthor, busy, commentsOpen, commentInput,
  onLike, onToggleComments, onCommentInput, onComment, onOpenInvestor, onDeleted, onOpenProfile,
}: FeedPostCardProps) {
  const [deleting, setDeleting] = useState(false)
  const { showError } = useToast()
  const postBusy = busy || deleting
  const authorHref = `/startups/${encodeURIComponent(post.autorId)}`
  const authorLabel = `Abrir perfil da ${post.autorNome}`
  const authorAvatar = <FeedAvatar nome={post.autorNome} imagem={post.autorImagem} tipo={post.autorTipo} />

  const excluir = async () => {
    if (!post.meuPost || postBusy || !window.confirm('Excluir esta publicação? Esta ação não pode ser desfeita.')) return
    setDeleting(true)
    try {
      await excluirPostagem(post.id)
      onDeleted(post.id)
    } catch (error) {
      showError(traduzirErroApi(error))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <article id={id} className={`feed-post${highlighted ? ' startup-profile-post--highlighted' : ''}`}>
      <header className="feed-post-header">
        {linkAuthor ? <a className="feed-author-avatar-link" href={authorHref} aria-label={authorLabel}>{authorAvatar}</a> : authorAvatar}
        <div className="feed-post-author"><div><strong>{linkAuthor ? <a className="feed-author-name-link" href={authorHref}>{post.autorNome}</a> : post.autorNome}</strong><span className={`feed-role feed-role-${post.autorTipo}`}>{post.autorTipo === 'startup' ? 'Startup' : 'Investidor'}</span></div><p>{post.autorDescricao || (post.autorTipo === 'startup' ? 'Startup' : 'Investidor')} · <time dateTime={post.criadoEm}>{relativeTime(post.criadoEm)}</time></p></div>
        {post.meuPost && <button className="feed-delete" type="button" aria-label="Excluir publicação" title="Excluir publicação" disabled={postBusy} onClick={() => void excluir()}><Trash2 size={17} aria-hidden="true" /></button>}
      </header>
      <div className="feed-post-category" data-category={post.categoria}><FeedCategoryArtwork category={post.categoria} size={21} />{feedPostCategoryLabels[post.categoria]}</div>
      <p className="feed-post-content">{post.conteudo.split(/((?<!\S)#[\p{L}\p{N}_]+)/u).map((part, index) => index % 2 ? <span className="feed-hashtag" key={index}>{part}</span> : part)}</p>
      {post.imagemUrl && <div className="feed-post-media"><ZoomableImage src={post.imagemUrl} alt={`Imagem publicada por ${post.autorNome}`} loading="lazy" /></div>}
      {post.youtubeVideoId && <div className="feed-post-media feed-post-video"><iframe src={`https://www.youtube-nocookie.com/embed/${post.youtubeVideoId}`} title={`Vídeo publicado por ${post.autorNome}`} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen /></div>}
      {post.metricaRotulo && post.metricaValor && <div className="feed-metric"><DashboardArtwork src={metricArt} size={34} className="feed-art" /><div><span>{post.metricaRotulo}</span><strong>{post.metricaValor}</strong></div></div>}
      <div className="feed-post-stats"><span>{post.curtidas} curtida{post.curtidas === 1 ? '' : 's'}</span><span>{post.comentarios.length} comentário{post.comentarios.length === 1 ? '' : 's'}</span></div>
      <div className={`feed-post-actions${onOpenProfile ? ' feed-post-actions-with-profile' : ''}`}>
        <button className={post.curtidoPorMim ? 'is-liked' : ''} type="button" disabled={postBusy} onClick={onLike}><Heart size={18} fill={post.curtidoPorMim ? 'currentColor' : 'none'} />{post.curtidoPorMim ? 'Curtido' : 'Curtir'}</button>
        <button type="button" aria-expanded={commentsOpen} onClick={onToggleComments}><MessageCircle size={18} />Comentar</button>
        {onOpenProfile && <button type="button" onClick={onOpenProfile}><Building2 size={18} />Analisar perfil</button>}
      </div>
      {commentsOpen && <div className="feed-comments">
        {post.comentarios.length > 0 && <div className="feed-comments-list">{post.comentarios.map((comment) => <div className="feed-comment" key={comment.id}>
          {comment.autorTipo === 'startup'
            ? <a className="feed-comment-profile-avatar" href={`/startups/${encodeURIComponent(comment.autorId)}`} aria-label={`Ver perfil de ${comment.autorNome}`}><FeedAvatar nome={comment.autorNome} imagem={comment.autorImagem} tipo={comment.autorTipo} small /></a>
            : <button className="feed-comment-profile-avatar" type="button" onClick={() => onOpenInvestor(comment.autorId)} aria-label={`Ver perfil de ${comment.autorNome}`}><FeedAvatar nome={comment.autorNome} imagem={comment.autorImagem} tipo={comment.autorTipo} small /></button>}
          <div><p><strong>{comment.autorTipo === 'startup'
            ? <a className="feed-comment-profile-name" href={`/startups/${encodeURIComponent(comment.autorId)}`}>{comment.autorNome}</a>
            : <button className="feed-comment-profile-name" type="button" onClick={() => onOpenInvestor(comment.autorId)}>{comment.autorNome}</button>}</strong><span>{relativeTime(comment.criadoEm)}</span></p><div>{comment.conteudo}</div></div>
        </div>)}</div>}
        <form className="feed-comment-form" onSubmit={(event) => { event.preventDefault(); if (!postBusy) onComment() }}><input maxLength={500} value={commentInput} onChange={(event) => onCommentInput(event.target.value)} placeholder="Escreva um comentário…" aria-label="Novo comentário" /><button type="submit" disabled={!commentInput.trim() || postBusy} aria-label="Publicar comentário"><Send size={17} /></button></form>
      </div>}
    </article>
  )
}

export function FeedCategoryArtwork({ category, size }: { category: PostCategory; size: number }) {
  return <DashboardArtwork src={categoryArtwork[category]} size={size} className="feed-art" />
}

export function FeedAvatar({ nome, imagem, tipo = 'startup', large = false, small = false }: { nome?: string; imagem: string | null; tipo?: 'startup' | 'investidor'; large?: boolean; small?: boolean }) {
  const classes = ['feed-avatar', large ? 'feed-avatar-large' : '', small ? 'feed-avatar-small' : ''].filter(Boolean).join(' ')
  const fallback = tipo === 'investidor' ? genericInvestorImage : genericStartupImage
  return <div className={classes}><img
    src={imagem || fallback}
    alt={imagem ? `Imagem de perfil de ${nome || 'usuário'}` : ''}
    onError={(event) => {
      event.currentTarget.onerror = null
      event.currentTarget.src = fallback
    }}
  /></div>
}

function relativeTime(value: string) {
  const date = new Date(value)
  const seconds = Math.round((date.getTime() - Date.now()) / 1000)
  const formatter = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' })
  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]]
  for (const [unit, size] of units) if (Math.abs(seconds) >= size) return formatter.format(Math.round(seconds / size), unit)
  return 'agora'
}
