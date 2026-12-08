import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2, MessageSquare } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { CommentThread } from '../components/CommentThread';
import type { CommentNode, Review } from '../types';

export function ThreadDetail() {
  const { id } = useParams<{ id: string }>();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [review, setReview] = useState<Review | null>(null);
  const [comments, setComments] = useState<CommentNode[]>([]);
  const [loading, setLoading] = useState(true);

  // Novo comentário raiz
  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  // Edição da crítica principal
  const [isEditingReview, setIsEditingReview] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');

  const fetchThread = useCallback(async () => {
    if (!id) return;
    try {
      const res = await api.get<{ review: Review; comments: CommentNode[] }>(
        `/reviews/${id}`
      );
      setReview(res.data.review);
      setComments(res.data.comments);
      setEditTitle(res.data.review.title);
      setEditContent(res.data.review.content);
    } catch (error) {
      console.error('Erro ao carregar discussão:', error);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchThread();
  }, [fetchThread]);

  const movieObj =
    review && typeof review.movieId === 'object' && review.movieId !== null
      ? review.movieId
      : null;

  const movieId = movieObj ? movieObj._id : (review?.movieId as string);
  const isReviewAuthor =
    Boolean(user) && Boolean(review) && user?.id === review?.userId._id;

  async function handleUpdateReview(e: FormEvent) {
    e.preventDefault();
    if (!id || !editTitle.trim() || !editContent.trim()) return;
    try {
      await api.put(`/reviews/${id}`, {
        title: editTitle.trim(),
        content: editContent.trim(),
      });
      setIsEditingReview(false);
      await fetchThread();
    } catch (error) {
      console.error('Erro ao editar crítica:', error);
    }
  }

  async function handleDeleteReview() {
    if (!id || !window.confirm('Deseja excluir esta crítica e toda a discussão?')) {
      return;
    }
    try {
      await api.delete(`/reviews/${id}`);
      navigate(movieId ? `/movies/${movieId}` : '/');
    } catch (error) {
      console.error('Erro ao excluir crítica:', error);
    }
  }

  async function handleCreateRootComment(e: FormEvent) {
    e.preventDefault();
    if (!id || !newComment.trim()) return;
    setSubmittingComment(true);
    try {
      await api.post(`/reviews/${id}/comments`, {
        content: newComment.trim(),
        parentId: null,
      });
      setNewComment('');
      await fetchThread();
    } finally {
      setSubmittingComment(false);
    }
  }

  async function handleReplyComment(parentId: string, content: string) {
    if (!id) return;
    await api.post(`/reviews/${id}/comments`, { content, parentId });
    await fetchThread();
  }

  async function handleEditComment(commentId: string, content: string) {
    await api.put(`/comments/${commentId}`, { content });
    await fetchThread();
  }

  async function handleDeleteComment(commentId: string) {
    if (!window.confirm('Deseja excluir este comentário?')) return;
    await api.delete(`/comments/${commentId}`);
    await fetchThread();
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 animate-pulse">
        <div className="h-56 bg-[#14161B] border border-[#23262F] rounded-xl" />
        <div className="h-64 bg-[#14161B] border border-[#23262F] rounded-xl" />
      </div>
    );
  }

  if (!review) {
    return (
      <div className="bg-[#14161B] border border-[#23262F] rounded-xl p-12 text-center">
        <h1 className="font-serif text-2xl text-zinc-100">
          Discussão não encontrada
        </h1>
        <Link
          to="/"
          className="inline-flex items-center gap-2 mt-4 text-sm text-rose-400"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar ao catálogo
        </Link>
      </div>
    );
  }

  const formattedDate = new Date(review.createdAt).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Navegação de Retorno para a Sala do Filme */}
      {movieId && (
        <Link
          to={`/movies/${movieId}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-rose-400 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>
            Voltar para{' '}
            <strong className="text-zinc-200">
              {movieObj ? `${movieObj.title} (${movieObj.releaseYear})` : 'o filme'}
            </strong>
          </span>
        </Link>
      )}

      {/* Post Principal (Crítica / Tese) */}
      <article className="bg-[#14161B] border border-[#23262F] rounded-xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400 pb-4 border-b border-[#23262F]">
          <div className="flex items-center gap-2.5">
            <Link
              to={`/users/${review.userId._id}`}
              className="flex items-center gap-2 font-semibold text-zinc-200 hover:text-rose-400 transition"
            >
              <span className="w-7 h-7 rounded-full bg-rose-600/20 border border-rose-500/40 flex items-center justify-center text-xs text-rose-300">
                {review.userId.name.charAt(0).toUpperCase()}
              </span>
              <span>{review.userId.name}</span>
            </Link>
            <span className="text-zinc-600">•</span>
            <time className="font-mono text-zinc-500">{formattedDate}</time>
          </div>

          {isReviewAuthor && !isEditingReview && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsEditingReview(true)}
                className="inline-flex items-center gap-1 text-zinc-400 hover:text-zinc-100 transition cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Editar</span>
              </button>
              <button
                type="button"
                onClick={handleDeleteReview}
                className="inline-flex items-center gap-1 text-zinc-400 hover:text-red-400 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Excluir</span>
              </button>
            </div>
          )}
        </div>

        {isEditingReview ? (
          <form onSubmit={handleUpdateReview} className="mt-5 space-y-4">
            <input
              type="text"
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full bg-[#0C0D10] border border-[#23262F] focus:border-rose-500/70 rounded-lg px-3.5 py-2 text-base font-serif text-zinc-100 outline-none"
            />
            <textarea
              rows={7}
              required
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="w-full bg-[#0C0D10] border border-[#23262F] focus:border-rose-500/70 rounded-lg p-3.5 text-sm text-zinc-100 outline-none leading-relaxed"
            />
            <div className="flex items-center gap-3">
              <button
                type="submit"
                className="bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium px-4 py-2 rounded-lg cursor-pointer"
              >
                Salvar alterações
              </button>
              <button
                type="button"
                onClick={() => setIsEditingReview(false)}
                className="text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-5">
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-zinc-100 leading-snug">
              {review.title}
            </h1>
            <div className="mt-4 text-sm sm:text-base text-zinc-200/95 leading-relaxed whitespace-pre-line">
              {review.content}
            </div>
          </div>
        )}
      </article>

      {/* Área de Comentários e Threads Ramificadas */}
      <section className="bg-[#14161B] border border-[#23262F] rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-zinc-200">
          <MessageSquare className="w-4 h-4 text-rose-500" />
          <span>Debate em Threads</span>
        </div>

        {/* Caixa para Iniciar Novo Ramo de Comentário */}
        {isAuthenticated ? (
          <form onSubmit={handleCreateRootComment} className="space-y-3">
            <textarea
              rows={3}
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Adicione uma leitura complementar ou contraponto à crítica..."
              className="w-full bg-[#0C0D10] border border-[#23262F] focus:border-rose-500/70 rounded-lg p-3.5 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submittingComment || !newComment.trim()}
                className="bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white text-xs font-medium px-4 py-2 rounded-lg transition cursor-pointer"
              >
                {submittingComment ? 'Publicando...' : 'Comentar no tópico'}
              </button>
            </div>
          </form>
        ) : (
          <div className="p-4 rounded-lg bg-[#0C0D10] border border-[#23262F] text-xs text-zinc-400">
            <Link
              to="/login"
              className="text-rose-400 hover:underline font-medium"
            >
              Faça login
            </Link>{' '}
            para comentar ou responder às ramificações desta discussão.
          </div>
        )}

        {/* Árvore Recursiva */}
        <div className="pt-2 border-t border-[#23262F]">
          {comments.length === 0 ? (
            <p className="text-xs text-zinc-500 py-6 text-center">
              Nenhum comentário publicado ainda. Inicie a conversa acima.
            </p>
          ) : (
            comments.map((node) => (
              <CommentThread
                key={node._id}
                node={node}
                onReply={handleReplyComment}
                onEdit={handleEditComment}
                onDelete={handleDeleteComment}
              />
            ))
          )}
        </div>
      </section>
    </div>
  );
}