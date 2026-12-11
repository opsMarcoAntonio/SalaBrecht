import { MovieSynopsis } from '../models/MovieSynopsis';

const TMDB_API_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_URL = 'https://image.tmdb.org/t/p/w500';
const CACHE_MAX_AGE_MS = 180 * 24 * 60 * 60 * 1000;

interface TmdbFindResponse {
  movie_results?: Array<{ id: number }>;
}

interface TmdbMovieDetails {
  overview?: string;
  original_language?: string;
}

interface TmdbMovieImages {
  posters?: Array<{
    file_path: string;
    iso_639_1: string | null;
  }>;
}

export class TmdbSynopsisError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number
  ) {
    super(message);
    this.name = 'TmdbSynopsisError';
  }
}

export function requireTmdbAccessToken(): string {
  const token = process.env.TMDB_ACCESS_TOKEN?.trim();
  if (!token) {
    throw new TmdbSynopsisError(
      'TMDB_ACCESS_TOKEN precisa estar configurado para carregar sinopses.',
      503
    );
  }
  return token;
}

async function requestTmdb<T>(
  path: string,
  params: Record<string, string>,
  token: string
): Promise<T> {
  const url = new URL(`${TMDB_API_URL}${path}`);
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));

  let response: Response;
  try {
    response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new TmdbSynopsisError('Não foi possível conectar à API TMDB.', 502);
  }

  if (!response.ok) {
    const statusCode = response.status === 429 || response.status >= 500 ? 503 : 502;
    throw new TmdbSynopsisError(
      `A API TMDB respondeu com HTTP ${response.status}.`,
      statusCode
    );
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new TmdbSynopsisError('A API TMDB retornou uma resposta inválida.', 502);
  }
}

function buildPosterUrl(posterPath: string | null): string | null {
  if (!posterPath) return null;
  return `${TMDB_IMAGE_URL}/${posterPath.replace(/^\/+/, '')}`;
}

function isPortuguese(language: string | null | undefined): boolean {
  return language?.split('-')[0].toLowerCase() === 'pt';
}

function selectPoster(
  posters: NonNullable<TmdbMovieImages['posters']>,
  originalLanguage: string | null
): { posterPath: string | null; posterLanguage: string | null } {
  const availablePosters = posters.filter(
    (poster) => poster.file_path && !isPortuguese(poster.iso_639_1)
  );
  const findByLanguage = (language: string) =>
    availablePosters.find((poster) => poster.iso_639_1 === language);
  const originalPoster =
    originalLanguage && !isPortuguese(originalLanguage)
      ? findByLanguage(originalLanguage)
      : undefined;
  const selectedPoster =
    originalPoster ??
    availablePosters.find((poster) => poster.iso_639_1 === null) ??
    findByLanguage('en') ??
    availablePosters[0];

  return {
    posterPath: selectedPoster?.file_path ?? null,
    posterLanguage: selectedPoster?.iso_639_1 ?? null,
  };
}

async function fetchMovieDetailsByImdbId(
  imdbId: string
): Promise<{
  synopsis: string;
  posterPath: string | null;
  posterLanguage: string | null;
}> {
  const token = requireTmdbAccessToken();
  const match = await requestTmdb<TmdbFindResponse>(
    `/find/${encodeURIComponent(imdbId)}`,
    { external_source: 'imdb_id', language: 'pt-BR' },
    token
  );
  const tmdbId = match.movie_results?.[0]?.id;
  if (!Number.isSafeInteger(tmdbId)) {
    throw new TmdbSynopsisError(`TMDB não encontrou o filme IMDb ${imdbId}.`, 502);
  }

  let synopsis: string | null = null;
  let originalLanguage: string | null = null;
  for (const language of ['pt-BR', 'en-US']) {
    const movie = await requestTmdb<TmdbMovieDetails>(
      `/movie/${tmdbId}`,
      { language },
      token
    );
    if (typeof movie.original_language === 'string') {
      originalLanguage ??= movie.original_language.trim().toLowerCase();
    }
    if (typeof movie.overview === 'string' && movie.overview.trim()) {
      synopsis = movie.overview.trim();
      break;
    }
  }

  if (!synopsis) {
    throw new TmdbSynopsisError(`TMDB não tem sinopse para o filme IMDb ${imdbId}.`, 502);
  }

  const imageLanguages = [
    ...(originalLanguage && !isPortuguese(originalLanguage) ? [originalLanguage] : []),
    'en',
    'null',
  ];
  const images = await requestTmdb<TmdbMovieImages>(
    `/movie/${tmdbId}/images`,
    { include_image_language: [...new Set(imageLanguages)].join(',') },
    token
  );
  const poster = selectPoster(images.posters ?? [], originalLanguage);

  return { synopsis, ...poster };
}

export async function getMovieSynopsis(
  imdbId: string
): Promise<{
  synopsis: string;
  synopsisSource: 'TMDB';
  posterUrl: string | null;
}> {
  const now = Date.now();
  const cached = await MovieSynopsis.findOne({ movieId: imdbId }).lean();
  if (cached) {
    const age = now - cached.fetchedAt.getTime();
    if (
      cached.source === 'TMDB' &&
      age >= 0 &&
      age < CACHE_MAX_AGE_MS &&
      cached.posterLanguage !== undefined
    ) {
      return {
        synopsis: cached.synopsis,
        synopsisSource: 'TMDB',
        posterUrl: buildPosterUrl(cached.posterPath ?? null),
      };
    }
  }

  const { synopsis, posterPath, posterLanguage } =
    await fetchMovieDetailsByImdbId(imdbId);
  await MovieSynopsis.findOneAndUpdate(
    { movieId: imdbId },
    {
      $set: {
        synopsis,
        posterPath,
        posterLanguage,
        source: 'TMDB',
        fetchedAt: new Date(),
      },
    },
    { upsert: true, new: true, runValidators: true }
  );

  return {
    synopsis,
    synopsisSource: 'TMDB',
    posterUrl: buildPosterUrl(posterPath),
  };
}
