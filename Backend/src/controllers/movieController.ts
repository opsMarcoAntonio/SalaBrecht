import { Request, Response } from 'express';
import { Movie } from '../models/Movie';
import { getMovieSynopsis, TmdbSynopsisError } from '../services/tmdbSynopsis';

function parsePositiveInteger(value: unknown, fallback: number): number | undefined {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return undefined;

  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : undefined;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listMovies(req: Request, res: Response): Promise<void> {
  const page = parsePositiveInteger(req.query.page, 1);
  const requestedLimit = parsePositiveInteger(req.query.limit, 20);
  const search = req.query.search;

  if (page === undefined || requestedLimit === undefined) {
    res.status(400).json({ error: 'Página e limite devem ser números inteiros positivos.' });
    return;
  }
  if (search !== undefined && typeof search !== 'string') {
    res.status(400).json({ error: 'Busca deve ser um texto.' });
    return;
  }

  const limit = Math.min(requestedLimit, 20);
  const title = typeof search === 'string' ? search.trim() : '';
  const filter = {
    isActive: { $ne: false },
    ...(title ? { title: { $regex: escapeRegExp(title), $options: 'i' } } : {}),
  };

  try {
    const [movies, total] = await Promise.all([
      Movie.find(filter)
        .sort({ title: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Movie.countDocuments(filter),
    ]);

    const moviesWithSynopsis = await Promise.all(
      movies.map(async (movie) => ({
        ...movie,
        ...(await getMovieSynopsis(movie._id)),
      }))
    );

    res.json({
      data: moviesWithSynopsis,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Erro ao listar filmes:', error);
    if (error instanceof TmdbSynopsisError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Erro interno ao listar filmes.' });
  }
}

export async function getMovieById(req: Request, res: Response): Promise<void> {
  try {
    const movie = await Movie.findOne({
      _id: req.params.id,
      isActive: { $ne: false },
    }).lean();
    if (!movie) {
      res.status(404).json({ error: 'Filme não encontrado.' });
      return;
    }

    res.json({ ...movie, ...(await getMovieSynopsis(movie._id)) });
  } catch (error) {
    console.error('Erro ao buscar filme:', error);
    if (error instanceof TmdbSynopsisError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Erro interno ao buscar filme.' });
  }
}
