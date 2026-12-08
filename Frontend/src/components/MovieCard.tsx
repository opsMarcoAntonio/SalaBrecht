import { Link } from 'react-router-dom';
import { Star, Film } from 'lucide-react';
import type { Movie } from '../types';

interface MovieCardProps {
  movie: Movie;
}

export function MovieCard({ movie }: MovieCardProps) {
  return (
    <Link
      to={`/movies/${movie._id}`}
      className="group flex flex-col gap-2 focus:outline-none"
    >
      {/* Moldura 2:3 estilo Letterboxd */}
      <div className="relative aspect-[2/3] w-full rounded-md overflow-hidden bg-[#14161B] border border-[#23262F] group-hover:border-rose-500/80 group-hover:shadow-[0_0_24px_-6px_rgba(225,29,72,0.45)] transition-all duration-200">
        {movie.posterUrl ? (
          <img
            src={movie.posterUrl}
            alt={movie.title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        ) : (
          /* Cartaz minimalista tipográfico quando posterUrl for null */
          <div className="w-full h-full p-4 flex flex-col justify-between bg-gradient-to-b from-[#191C24] via-[#12141A] to-[#0C0D10] relative">
            <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500 border-b border-zinc-800/80 pb-2">
              <span>{movie.releaseYear || 'S/D'}</span>
              <span>{movie._id}</span>
            </div>

            <div className="my-auto py-2">
              <p className="font-serif text-base sm:text-lg font-semibold text-zinc-100 leading-snug line-clamp-4 group-hover:text-rose-200 transition">
                {movie.title}
              </p>
              {movie.originalTitle && movie.originalTitle !== movie.title && (
                <p className="text-[11px] italic text-zinc-500 mt-1 line-clamp-2">
                  {movie.originalTitle}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-zinc-800/80">
              <span className="text-[10px] uppercase tracking-wider text-zinc-400 truncate max-w-[80%]">
                {movie.genres?.slice(0, 2).join(' · ') || 'Cinema'}
              </span>
              <Film className="w-3.5 h-3.5 text-rose-500/60 shrink-0" />
            </div>
          </div>
        )}

        {/* Overlay inferior no hover com nota da comunidade */}
        <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/95 via-black/70 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-between">
          <div className="flex items-center gap-1 text-amber-400 font-mono text-xs font-medium">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            <span>
              {movie.ratingsCount > 0 ? movie.averageRating.toFixed(1) : '—'}
            </span>
          </div>
          <span className="text-[11px] font-medium text-rose-300">
            Abrir sala →
          </span>
        </div>
      </div>

      {/* Legenda discreta abaixo do pôster */}
      <div className="px-0.5">
        <h3 className="text-sm font-medium text-zinc-200 group-hover:text-white truncate transition">
          {movie.title}
        </h3>
        <div className="flex items-center justify-between text-xs text-zinc-500 font-mono mt-0.5">
          <span>{movie.releaseYear || '—'}</span>
          {movie.ratingsCount > 0 && (
            <span className="flex items-center gap-1 text-amber-400/90">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
              {movie.averageRating.toFixed(1)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}