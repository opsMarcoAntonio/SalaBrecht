import { Link } from 'react-router-dom';
import { MessageSquare, ArrowUpRight } from 'lucide-react';
import type { Review } from '../types';

interface ReviewTopicCardProps {
  review: Review;
  showMovieBadge?: boolean;
}

export function ReviewTopicCard({
  review,
  showMovieBadge = false,
}: ReviewTopicCardProps) {
  const formattedDate = new Date(review.createdAt).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const movieObj =
    typeof review.movieId === 'object' && review.movieId !== null
      ? review.movieId
      : null;

  return (
    <article className="bg-[#14161B] border border-[#23262F] hover:border-zinc-700 rounded-lg p-5 transition group">
      {/* Metadados estilo Reddit */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400 mb-2.5">
        <div className="flex items-center gap-2">
          <Link
            to={`/users/${review.userId._id}`}
            className="flex items-center gap-2 font-medium text-zinc-200 hover:text-rose-400 transition"
          >
            <span className="w-6 h-6 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-[11px] font-semibold text-rose-300">
              {review.userId.name.charAt(0).toUpperCase()}
            </span>
            <span>{review.userId.name}</span>
          </Link>
          <span className="text-zinc-600">•</span>
          <time className="font-mono text-[11px] text-zinc-500">
            {formattedDate}
          </time>
        </div>

        {showMovieBadge && movieObj && (
          <Link
            to={`/movies/${movieObj._id}`}
            className="font-mono text-[11px] px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300 hover:border-rose-500/50 transition"
          >
            {movieObj.title} ({movieObj.releaseYear})
          </Link>
        )}
      </div>

      {/* Título e corpo editorial da crítica */}
      <Link to={`/reviews/${review._id}`} className="block">
        <h3 className="font-serif text-xl font-semibold text-zinc-100 group-hover:text-rose-300 transition leading-snug">
          {review.title}
        </h3>
        <p className="text-sm text-zinc-300/90 mt-2 leading-relaxed line-clamp-3 whitespace-pre-line">
          {review.content}
        </p>
      </Link>

      {/* Barra inferior de ação da thread */}
      <div className="mt-4 pt-3 border-t border-[#23262F]/80 flex items-center justify-between">
        <Link
          to={`/reviews/${review._id}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-rose-400 transition"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>
            {review.commentsCount ?? 0}{' '}
            {review.commentsCount === 1 ? 'comentário' : 'comentários'} na thread
          </span>
        </Link>

        <Link
          to={`/reviews/${review._id}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-rose-400 opacity-80 group-hover:opacity-100 transition"
        >
          <span>Entrar no debate</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </article>
  );
}