import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import axios from 'axios';
import {
  Eye,
  Star,
  Clock,
  Calendar,
  MessageSquarePlus,
  Film,
  ArrowLeft,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { StarRating } from '../components/StarRating';
import { ReviewTopicCard } from '../components/ReviewTopicCard';
import type { Movie, Review } from '../types';

export function MovieCommunity() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated } = useAuth();

  const [movie, setMovie] = useState<Movie | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [watched, setWatched] = useState(false);
  const [userRating, setUserRating] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Estado do formulário de nova crítica (tópico)
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewContent, setReviewContent] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!id) return;
    let active = true;

    async function loadMovieData() {
      setLoading(true);
      setLoadError('');
      try {
        const [movieRes, reviewsRes] = await Promise.all([
          api.get<Movie>(`/movies/${id}`),
          api.get<Review[]>(`/movies/${id}/reviews`),
        ]);

        if (!active) return;
        setMovie(movieRes.data);
        setReviews(reviewsRes.data);

        if (isAuthenticated) {
          const statusRes = await api.get<{
            watched: boolean;
            userRating: number | null;
          }>(`/movies/${id}/me`);
          if (active) {
            setWatched(statusRes.data.watched);
            setUserRating(statusRes.data.userRating);
          }
        }
      } catch (error) {
        console.error('Erro ao carregar dados do filme:', error);
        if (active) {
          setLoadError(
            axios.isAxiosError(error) && typeof error.response?.data?.error === 'string'
              ? error.response.data.error
              : 'Não foi possível carregar os dados do filme.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadMovieData();
    return () => {
      active = false;
    };
  }, [id, isAuthenticated]);

  async function handleToggleWatched() {
    if (!id || !isAuthenticated) return;
    try {
      const res = await api.post<{ watched: boolean }>(`/movies/${id}/watch`);
      setWatched(res.data.watched);
    } catch (error) {
      console.error('Erro ao atualizar status de assistido:', error);
    }
  }

  async function handleRate(score: number) {
    if (!id || !isAuthenticated || !movie) return;
    try {
      const res = await api.put<{
        userRating: number;
        averageRating: number;
        ratingsCount: number;
      }>(`/movies/${id}/rating`, { score });

      setUserRating(res.data.userRating);
      setMovie({
        ...movie,
        averageRating: res.data.averageRating,
        ratingsCount: res.data.ratingsCount,
      });
    } catch (error) {
      console.error('Erro ao registrar nota:', error);
    }
  }

  async function handleRemoveRating() {
    if (!id || !isAuthenticated || !movie) return;
    try {
      const res = await api.delete<{
        userRating: null;
        averageRating: number;
        ratingsCount: number;
      }>(`/movies/${id}/rating`);

      setUserRating(null);
      setMovie({
        ...movie,
        averageRating: res.data.averageRating,
        ratingsCount: res.data.ratingsCount,
      });
    } catch (error) {
      console.error('Erro ao remover nota:', error);
    }
  }

  async function handleCreateReview(e: FormEvent) {
    e.preventDefault();
    if (!id || !reviewTitle.trim() || !reviewContent.trim()) return;

    setFormError('');
    setSubmittingReview(true);
    try {
      const res = await api.post<Review>(`/movies/${id}/reviews`, {
        title: reviewTitle.trim(),
        content: reviewContent.trim(),
      });

      setReviews([{ ...res.data, commentsCount: 0 }, ...reviews]);
      setReviewTitle('');
      setReviewContent('');
      setShowReviewForm(false);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data?.error) {
        setFormError(err.response.data.error);
      } else {
        setFormError('Erro ao publicar tópico de discussão.');
      }
    } finally {
      setSubmittingReview(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-64 bg-[#14161B] border border-[#23262F] rounded-xl" />
        <div className="h-40 bg-[#14161B] border border-[#23262F] rounded-xl" />
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="bg-[#14161B] border border-[#23262F] rounded-xl p-12 text-center">
        <h1 className="font-serif text-2xl text-zinc-100">
          {loadError || 'Obra não encontrada no catálogo'}
        </h1>
        <Link
          to="/"
          className="inline-flex items-center gap-2 mt-4 text-sm text-rose-400 hover:text-rose-300"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar ao catálogo
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-200 transition"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Voltar ao catálogo</span>
      </Link>

      {/* Cabeçalho do Filme estilo Letterboxd */}
      <section className="bg-[#14161B] border border-[#23262F] rounded-xl p-6 sm:p-8">
        <div className="flex flex-col md:flex-row gap-8">
          {/* Pôster 2:3 */}
          <div className="w-44 sm:w-52 shrink-0 mx-auto md:mx-0">
            <div className="aspect-[2/3] rounded-lg overflow-hidden bg-[#0C0D10] border border-[#23262F] shadow-xl">
              {movie.posterUrl ? (
                <img
                  src={movie.posterUrl}
                  alt={movie.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full p-5 flex flex-col justify-between bg-gradient-to-b from-[#191C24] to-[#0C0D10]">
                  <span className="font-mono text-xs text-zinc-500">
                    {movie._id}
                  </span>
                  <p className="font-serif text-lg font-semibold text-zinc-100 leading-snug">
                    {movie.title}
                  </p>
                  <Film className="w-4 h-4 text-rose-500/70" />
                </div>
              )}
            </div>
          </div>

          {/* Metadados e Controles */}
          <div className="flex-1 flex flex-col justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-zinc-400 mb-2">
                {movie.releaseYear && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-zinc-500" />
                    {movie.releaseYear}
                  </span>
                )}
                {movie.runtimeMinutes && (
                  <>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-zinc-500" />
                      {movie.runtimeMinutes} min
                    </span>
                  </>
                )}
                <span>•</span>
                <span className="text-zinc-500">{movie._id}</span>
              </div>

              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-zinc-100 leading-tight">
                {movie.title}
              </h1>

              {movie.originalTitle && movie.originalTitle !== movie.title && (
                <p className="text-sm italic text-zinc-400 mt-1">
                  Título original: {movie.originalTitle}
                </p>
              )}

              {movie.genres && movie.genres.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4">
                  {movie.genres.map((genre) => (
                    <span
                      key={genre}
                      className="text-xs px-2.5 py-1 rounded-md bg-[#0C0D10] border border-[#23262F] text-zinc-300"
                    >
                      {genre}
                    </span>
                  ))}
                </div>
              )}

              <p className="text-sm text-zinc-300/90 mt-5 leading-relaxed">
                {movie.synopsis ||
                  'Sinopse ainda não catalogada. Abra um tópico abaixo para iniciar a leitura crítica desta obra.'}
              </p>
              {movie.synopsisSource === 'TMDB' && (
                <p className="text-[11px] text-zinc-500 mt-1">
                  Sinopse fornecida por TMDB.
                </p>
              )}
            </div>

            {/* Barra Inferior: Nota da Comunidade + Ações do Usuário */}
            <div className="pt-5 border-t border-[#23262F] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              {/* Média Sala Brecht */}
              <div className="flex items-center gap-3">
                <div className="px-3 py-2 rounded-lg bg-[#0C0D10] border border-[#23262F] flex items-center gap-2">
                  <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
                  <div>
                    <span className="font-mono text-lg font-bold text-zinc-100">
                      {movie.ratingsCount > 0
                        ? movie.averageRating.toFixed(1)
                        : '—'}
                    </span>
                    <span className="text-xs text-zinc-500 ml-1">/ 5.0</span>
                  </div>
                </div>
                <div className="text-xs text-zinc-400">
                  <p className="font-medium text-zinc-300">Média Sala Brecht</p>
                  <p className="font-mono text-zinc-500">
                    {movie.ratingsCount}{' '}
                    {movie.ratingsCount === 1 ? 'avaliação' : 'avaliações'}
                  </p>
                </div>
              </div>

              {/* Interações (Assistido + Minha Nota) */}
              {isAuthenticated ? (
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleToggleWatched}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border transition cursor-pointer ${
                      watched
                        ? 'bg-emerald-950/60 border-emerald-600/60 text-emerald-300'
                        : 'bg-[#0C0D10] border-[#23262F] text-zinc-300 hover:border-zinc-700'
                    }`}
                  >
                    <Eye className="w-4 h-4" />
                    <span>{watched ? 'Assistido' : 'Marcar como visto'}</span>
                  </button>

                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0C0D10] border border-[#23262F]">
                    <span className="text-xs text-zinc-400">Sua nota:</span>
                    <StarRating value={userRating} onChange={handleRate} />
                    {userRating !== null && (
                      <button
                        type="button"
                        onClick={handleRemoveRating}
                        className="text-zinc-500 hover:text-zinc-300 ml-1 cursor-pointer"
                        title="Remover nota"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-zinc-400">
                  <Link
                    to="/login"
                    className="text-rose-400 hover:underline font-medium"
                  >
                    Entre na sua conta
                  </Link>{' '}
                  para registrar visualização, avaliar ou abrir debates.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Comunidade de Discussão do Filme estilo Reddit */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#23262F] pb-4">
          <div>
            <h2 className="font-serif text-2xl font-bold text-zinc-100">
              Sala de Discussão
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Cada crítica publicada inaugura um tópico de debate sobre esta obra.
            </p>
          </div>

          {isAuthenticated && (
            <button
              type="button"
              onClick={() => setShowReviewForm(!showReviewForm)}
              className="inline-flex items-center gap-2 bg-rose-600 hover:bg-rose-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition cursor-pointer self-start"
            >
              <MessageSquarePlus className="w-4 h-4" />
              <span>{showReviewForm ? 'Cancelar' : 'Publicar Crítica / Tópico'}</span>
            </button>
          )}
        </div>

        {/* Formulário de Nova Crítica */}
        {showReviewForm && (
          <form
            onSubmit={handleCreateReview}
            className="bg-[#14161B] border border-rose-500/40 rounded-xl p-6 space-y-4"
          >
            <h3 className="font-serif text-lg font-semibold text-zinc-100">
              Novo tópico de análise para {movie.title}
            </h3>

            {formError && (
              <p className="text-xs text-red-400 bg-red-950/40 border border-red-800/50 px-3 py-2 rounded">
                {formError}
              </p>
            )}

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-zinc-400 mb-1.5">
                Título da crítica ou tese do debate
              </label>
              <input
                type="text"
                required
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Título da crítica"
                className="w-full bg-[#0C0D10] border border-[#23262F] focus:border-rose-500/70 rounded-lg px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-zinc-400 mb-1.5">
                Texto crítico
              </label>
              <textarea
                rows={6}
                required
                value={reviewContent}
                onChange={(e) => setReviewContent(e.target.value)}
                placeholder="Escreva sua crítica sobre o filme"
                className="w-full bg-[#0C0D10] border border-[#23262F] focus:border-rose-500/70 rounded-lg p-3.5 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none leading-relaxed"
              />
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowReviewForm(false)}
                className="px-4 py-2 text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submittingReview}
                className="bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-sm font-medium px-5 py-2 rounded-lg transition cursor-pointer"
              >
                {submittingReview ? 'Publicando...' : 'Publicar Tópico'}
              </button>
            </div>
          </form>
        )}

        {/* Lista de Críticas / Tópicos */}
        {reviews.length === 0 ? (
          <div className="bg-[#14161B] border border-[#23262F] rounded-xl py-12 px-4 text-center">
            <p className="font-serif text-lg text-zinc-300">
              A sala ainda está em silêncio.
            </p>
            <p className="text-xs text-zinc-500 mt-1">
              Seja o primeiro espectador a publicar uma crítica e abrir o debate
              sobre {movie.title}.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <ReviewTopicCard key={review._id} review={review} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}