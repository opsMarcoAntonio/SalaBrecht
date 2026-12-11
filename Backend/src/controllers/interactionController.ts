import { Request, Response } from 'express';
import { Movie } from '../models/Movie';
import { Rating, WatchedMovie } from '../models/Interactions';

function getAuthenticatedUserId(req: Request, res: Response): string | undefined {
  if (!req.userId) {
    res.status(401).json({ error: 'Token de autenticação não fornecido.' });
    return undefined;
  }
  return req.userId;
}

async function getMovie(req: Request, res: Response) {
  const movie = await Movie.findOne({
    _id: req.params.id,
    isActive: { $ne: false },
  }).lean();
  if (!movie) {
    res.status(404).json({ error: 'Filme não encontrado.' });
    return undefined;
  }
  return movie;
}

async function updateMovieRatingSummary(movieId: string) {
  const [summary] = await Rating.aggregate<{
    averageRating: number;
    ratingsCount: number;
  }>([
    { $match: { movieId } },
    {
      $group: {
        _id: null,
        averageRating: { $avg: '$score' },
        ratingsCount: { $sum: 1 },
      },
    },
  ]);
  const averageRating = summary?.averageRating ?? 0;
  const ratingsCount = summary?.ratingsCount ?? 0;

  await Movie.updateOne(
    { _id: movieId },
    { $set: { averageRating, ratingsCount } }
  );
  return { averageRating, ratingsCount };
}

export async function getMovieInteraction(req: Request, res: Response): Promise<void> {
  const userId = getAuthenticatedUserId(req, res);
  if (!userId) return;

  try {
    const movie = await getMovie(req, res);
    if (!movie) return;

    const [watched, rating] = await Promise.all([
      WatchedMovie.exists({ userId, movieId: movie._id }),
      Rating.findOne({ userId, movieId: movie._id }).lean(),
    ]);
    res.json({ watched: Boolean(watched), userRating: rating?.score ?? null });
  } catch (error) {
    console.error('Erro ao carregar interações do filme:', error);
    res.status(500).json({ error: 'Erro interno ao carregar interações do filme.' });
  }
}

export async function toggleWatched(req: Request, res: Response): Promise<void> {
  const userId = getAuthenticatedUserId(req, res);
  if (!userId) return;

  try {
    const movie = await getMovie(req, res);
    if (!movie) return;

    const existing = await WatchedMovie.findOne({ userId, movieId: movie._id });
    if (existing) {
      await existing.deleteOne();
      res.json({ watched: false });
      return;
    }

    await WatchedMovie.create({ userId, movieId: movie._id });
    res.json({ watched: true });
  } catch (error) {
    console.error('Erro ao atualizar filme assistido:', error);
    res.status(500).json({ error: 'Erro interno ao atualizar filme assistido.' });
  }
}

export async function rateMovie(req: Request, res: Response): Promise<void> {
  const userId = getAuthenticatedUserId(req, res);
  if (!userId) return;

  const { score } = req.body ?? {};
  if (
    typeof score !== 'number' ||
    !Number.isFinite(score) ||
    score < 0.5 ||
    score > 5 ||
    !Number.isInteger(score * 2)
  ) {
    res.status(400).json({ error: 'A nota deve variar de 0,5 a 5 em incrementos de meia estrela.' });
    return;
  }

  try {
    const movie = await getMovie(req, res);
    if (!movie) return;

    await Rating.findOneAndUpdate(
      { userId, movieId: movie._id },
      { $set: { score } },
      { upsert: true, new: true, runValidators: true }
    );
    const summary = await updateMovieRatingSummary(movie._id);
    res.json({ userRating: score, ...summary });
  } catch (error) {
    console.error('Erro ao registrar avaliação:', error);
    res.status(500).json({ error: 'Erro interno ao registrar avaliação.' });
  }
}

export async function removeMovieRating(req: Request, res: Response): Promise<void> {
  const userId = getAuthenticatedUserId(req, res);
  if (!userId) return;

  try {
    const movie = await getMovie(req, res);
    if (!movie) return;

    await Rating.deleteOne({ userId, movieId: movie._id });
    const summary = await updateMovieRatingSummary(movie._id);
    res.json({ userRating: null, ...summary });
  } catch (error) {
    console.error('Erro ao remover avaliação:', error);
    res.status(500).json({ error: 'Erro interno ao remover avaliação.' });
  }
}
