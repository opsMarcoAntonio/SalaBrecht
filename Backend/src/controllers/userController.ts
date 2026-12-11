import { Request, Response } from 'express';
import { Types } from 'mongoose';
import { Comment, Review } from '../models/Forum';
import { Movie } from '../models/Movie';
import { User } from '../models/User';
import { WatchedMovie } from '../models/Interactions';

function getAuthenticatedUserId(req: Request, res: Response): string | undefined {
  if (!req.userId) {
    res.status(401).json({ error: 'Token de autenticação não fornecido.' });
    return undefined;
  }
  return req.userId;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

export async function getProfile(req: Request, res: Response): Promise<void> {
  const viewerId = getAuthenticatedUserId(req, res);
  if (!viewerId) return;

  const profileId = req.params.id;
  if (!Types.ObjectId.isValid(profileId)) {
    res.status(404).json({ error: 'Usuário não encontrado.' });
    return;
  }

  try {
    const user = await User.findById(profileId)
      .select('name email bio avatarUrl favorites')
      .populate('favorites')
      .lean();

    if (!user) {
      res.status(404).json({ error: 'Usuário não encontrado.' });
      return;
    }

    const [watchedMovies, reviews] = await Promise.all([
      WatchedMovie.find({ userId: profileId })
        .sort({ watchedAt: -1 })
        .populate('movieId')
        .lean(),
      Review.find({ userId: profileId })
        .sort({ createdAt: -1 })
        .populate('userId', 'name avatarUrl')
        .populate('movieId', 'title releaseYear posterUrl')
        .lean(),
    ]);

    const reviewIds = reviews.map((review) => review._id);
    const commentCounts = await Comment.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { reviewId: { $in: reviewIds }, isDeleted: false } },
      { $group: { _id: '$reviewId', count: { $sum: 1 } } },
    ]);
    const countByReview = new Map(
      commentCounts.map(({ _id, count }) => [_id.toString(), count])
    );

    res.json({
      user: {
        id: user._id.toString(),
        ...(viewerId === profileId ? { email: user.email } : {}),
        name: user.name,
        bio: user.bio,
        avatarUrl: user.avatarUrl,
        favorites: user.favorites,
      },
      watchedMovies,
      reviews: reviews.map((review) => ({
        ...review,
        commentsCount: countByReview.get(review._id.toString()) ?? 0,
      })),
    });
  } catch (error) {
    console.error('Erro ao carregar perfil:', error);
    res.status(500).json({ error: 'Erro interno ao carregar perfil.' });
  }
}

export async function updateOwnProfile(req: Request, res: Response): Promise<void> {
  const userId = getAuthenticatedUserId(req, res);
  if (!userId) return;

  const { name, bio, favorites } = req.body ?? {};
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    typeof bio !== 'string' ||
    !isStringArray(favorites)
  ) {
    res.status(400).json({ error: 'Nome, biografia e lista de favoritos são obrigatórios.' });
    return;
  }

  const normalizedFavorites = favorites;
  if (normalizedFavorites.length > 4) {
    res.status(400).json({ error: 'A lista de favoritos pode conter no máximo 4 filmes.' });
    return;
  }
  if (new Set(normalizedFavorites).size !== normalizedFavorites.length) {
    res.status(400).json({ error: 'Não é permitido repetir filmes na lista de favoritos.' });
    return;
  }

  try {
    const matchingMovies = await Movie.countDocuments({
      _id: { $in: normalizedFavorites },
      isActive: { $ne: false },
    });
    if (matchingMovies !== normalizedFavorites.length) {
      res.status(400).json({ error: 'Um ou mais filmes favoritos não existem no catálogo.' });
      return;
    }

    const user = await User.findByIdAndUpdate(
      userId,
      {
        $set: {
          name: name.trim(),
          bio: bio.trim(),
          favorites: normalizedFavorites,
        },
      },
      { new: true, runValidators: true }
    )
      .select('name email bio avatarUrl favorites')
      .populate('favorites')
      .lean();

    if (!user) {
      res.status(404).json({ error: 'Usuário não encontrado.' });
      return;
    }

    res.json({
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      bio: user.bio,
      avatarUrl: user.avatarUrl,
      favorites: user.favorites,
    });
  } catch (error) {
    console.error('Erro ao atualizar perfil:', error);
    res.status(500).json({ error: 'Erro interno ao atualizar perfil.' });
  }
}
