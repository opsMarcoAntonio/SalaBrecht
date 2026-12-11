import { Request, Response } from 'express';
import { Types } from 'mongoose';
import { Comment, Review } from '../models/Forum';
import { Movie } from '../models/Movie';
import { User } from '../models/User';

interface CommentTreeNode {
  _id: string;
  reviewId: string;
  userId: { _id: string; name: string; avatarUrl?: string | null } | null;
  parentId: string | null;
  content: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  replies: CommentTreeNode[];
}

function getAuthenticatedUserId(req: Request, res: Response): string | undefined {
  if (!req.userId) {
    res.status(401).json({ error: 'Token de autenticação não fornecido.' });
    return undefined;
  }
  return req.userId;
}

function isNonEmptyText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export async function listMovieReviews(req: Request, res: Response): Promise<void> {
  const userId = getAuthenticatedUserId(req, res);
  if (!userId) return;

  try {
    const movie = await Movie.findOne({
      _id: req.params.id,
      isActive: { $ne: false },
    })
      .select('_id')
      .lean();
    if (!movie) {
      res.status(404).json({ error: 'Filme não encontrado.' });
      return;
    }

    const reviews = await Review.find({ movieId: movie._id })
      .sort({ createdAt: -1 })
      .populate('userId', 'name avatarUrl')
      .lean();
    const reviewIds = reviews.map((review) => review._id);
    const commentCounts = await Comment.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { reviewId: { $in: reviewIds }, isDeleted: false } },
      { $group: { _id: '$reviewId', count: { $sum: 1 } } },
    ]);
    const countByReview = new Map(
      commentCounts.map(({ _id, count }) => [_id.toString(), count])
    );

    res.json(
      reviews.map((review) => ({
        ...review,
        commentsCount: countByReview.get(review._id.toString()) ?? 0,
      }))
    );
  } catch (error) {
    console.error('Erro ao listar críticas do filme:', error);
    res.status(500).json({ error: 'Erro interno ao listar críticas do filme.' });
  }
}

export async function createMovieReview(req: Request, res: Response): Promise<void> {
  const userId = getAuthenticatedUserId(req, res);
  if (!userId) return;

  const { title, content } = req.body ?? {};
  if (!isNonEmptyText(title) || !isNonEmptyText(content)) {
    res.status(400).json({ error: 'Título e texto da crítica são obrigatórios.' });
    return;
  }

  try {
    const movie = await Movie.findOne({
      _id: req.params.id,
      isActive: { $ne: false },
    })
      .select('_id')
      .lean();
    if (!movie) {
      res.status(404).json({ error: 'Filme não encontrado.' });
      return;
    }

    const review = await Review.create({
      userId,
      movieId: movie._id,
      title: title.trim(),
      content: content.trim(),
    });
    await review.populate('userId', 'name avatarUrl');
    res.status(201).json({ ...review.toObject(), commentsCount: 0 });
  } catch (error) {
    console.error('Erro ao publicar crítica:', error);
    res.status(500).json({ error: 'Erro interno ao publicar crítica.' });
  }
}

export async function getReviewThread(req: Request, res: Response): Promise<void> {
  const userId = getAuthenticatedUserId(req, res);
  if (!userId) return;

  if (!Types.ObjectId.isValid(req.params.id)) {
    res.status(404).json({ error: 'Discussão não encontrada.' });
    return;
  }

  try {
    const review = await Review.findById(req.params.id)
      .populate('userId', 'name avatarUrl')
      .populate('movieId', 'title releaseYear posterUrl')
      .lean();
    if (!review) {
      res.status(404).json({ error: 'Discussão não encontrada.' });
      return;
    }

    const comments = await Comment.find({ reviewId: review._id })
      .sort({ createdAt: 1 })
      .lean();
    const authorIds = comments
      .map((comment) => comment.userId?.toString())
      .filter((id): id is string => Boolean(id));
    const authors = await User.find({ _id: { $in: authorIds } })
      .select('name avatarUrl')
      .lean();
    const authorById = new Map(
      authors.map((author) => [
        author._id.toString(),
        {
          _id: author._id.toString(),
          name: author.name,
          avatarUrl: author.avatarUrl,
        },
      ])
    );

    const nodes: CommentTreeNode[] = comments.map((comment) => ({
      _id: comment._id.toString(),
      reviewId: comment.reviewId.toString(),
      userId: comment.userId
        ? authorById.get(comment.userId.toString()) ?? null
        : null,
      parentId: comment.parentId?.toString() ?? null,
      content: comment.content,
      isDeleted: comment.isDeleted,
      createdAt: comment.createdAt.toISOString(),
      updatedAt: comment.updatedAt.toISOString(),
      replies: [],
    }));
    const nodeById = new Map(nodes.map((node) => [node._id, node]));
    const roots: CommentTreeNode[] = [];

    for (const node of nodes) {
      const parent = node.parentId ? nodeById.get(node.parentId) : undefined;
      if (parent) parent.replies.push(node);
      else roots.push(node);
    }

    res.json({ review, comments: roots });
  } catch (error) {
    console.error('Erro ao carregar discussão:', error);
    res.status(500).json({ error: 'Erro interno ao carregar discussão.' });
  }
}

export async function updateReview(req: Request, res: Response): Promise<void> {
  const userId = getAuthenticatedUserId(req, res);
  if (!userId) return;
  if (!Types.ObjectId.isValid(req.params.id)) {
    res.status(404).json({ error: 'Crítica não encontrada.' });
    return;
  }

  const { title, content } = req.body ?? {};
  if (!isNonEmptyText(title) || !isNonEmptyText(content)) {
    res.status(400).json({ error: 'Título e texto da crítica são obrigatórios.' });
    return;
  }

  try {
    const review = await Review.findOneAndUpdate(
      { _id: req.params.id, userId },
      { $set: { title: title.trim(), content: content.trim() } },
      { new: true, runValidators: true }
    )
      .populate('userId', 'name avatarUrl')
      .populate('movieId', 'title releaseYear posterUrl')
      .lean();
    if (!review) {
      res.status(404).json({ error: 'Crítica não encontrada.' });
      return;
    }
    res.json(review);
  } catch (error) {
    console.error('Erro ao atualizar crítica:', error);
    res.status(500).json({ error: 'Erro interno ao atualizar crítica.' });
  }
}

export async function deleteReview(req: Request, res: Response): Promise<void> {
  const userId = getAuthenticatedUserId(req, res);
  if (!userId) return;
  if (!Types.ObjectId.isValid(req.params.id)) {
    res.status(404).json({ error: 'Crítica não encontrada.' });
    return;
  }

  try {
    const review = await Review.findOne({ _id: req.params.id, userId }).select('_id');
    if (!review) {
      res.status(404).json({ error: 'Crítica não encontrada.' });
      return;
    }

    await Comment.deleteMany({ reviewId: review._id });
    await review.deleteOne();
    res.status(204).end();
  } catch (error) {
    console.error('Erro ao excluir crítica:', error);
    res.status(500).json({ error: 'Erro interno ao excluir crítica.' });
  }
}

export async function createComment(req: Request, res: Response): Promise<void> {
  const userId = getAuthenticatedUserId(req, res);
  if (!userId) return;
  if (!Types.ObjectId.isValid(req.params.id)) {
    res.status(404).json({ error: 'Discussão não encontrada.' });
    return;
  }

  const { content, parentId = null } = req.body ?? {};
  if (!isNonEmptyText(content)) {
    res.status(400).json({ error: 'O comentário não pode ficar vazio.' });
    return;
  }
  if (parentId !== null && (typeof parentId !== 'string' || !Types.ObjectId.isValid(parentId))) {
    res.status(400).json({ error: 'Comentário pai inválido.' });
    return;
  }

  try {
    const review = await Review.findById(req.params.id).select('_id');
    if (!review) {
      res.status(404).json({ error: 'Discussão não encontrada.' });
      return;
    }
    if (parentId) {
      const parent = await Comment.findOne({
        _id: parentId,
        reviewId: review._id,
        isDeleted: false,
      }).select('_id');
      if (!parent) {
        res.status(400).json({ error: 'Comentário pai inválido para esta discussão.' });
        return;
      }
    }

    const comment = await Comment.create({
      reviewId: review._id,
      userId,
      parentId,
      content: content.trim(),
    });
    res.status(201).json(comment);
  } catch (error) {
    console.error('Erro ao publicar comentário:', error);
    res.status(500).json({ error: 'Erro interno ao publicar comentário.' });
  }
}

export async function updateComment(req: Request, res: Response): Promise<void> {
  const userId = getAuthenticatedUserId(req, res);
  if (!userId) return;
  if (!Types.ObjectId.isValid(req.params.id)) {
    res.status(404).json({ error: 'Comentário não encontrado.' });
    return;
  }

  const { content } = req.body ?? {};
  if (!isNonEmptyText(content)) {
    res.status(400).json({ error: 'O comentário não pode ficar vazio.' });
    return;
  }

  try {
    const comment = await Comment.findOneAndUpdate(
      { _id: req.params.id, userId, isDeleted: false },
      { $set: { content: content.trim() } },
      { new: true, runValidators: true }
    ).lean();
    if (!comment) {
      res.status(404).json({ error: 'Comentário não encontrado.' });
      return;
    }
    res.json(comment);
  } catch (error) {
    console.error('Erro ao atualizar comentário:', error);
    res.status(500).json({ error: 'Erro interno ao atualizar comentário.' });
  }
}

export async function deleteComment(req: Request, res: Response): Promise<void> {
  const userId = getAuthenticatedUserId(req, res);
  if (!userId) return;
  if (!Types.ObjectId.isValid(req.params.id)) {
    res.status(404).json({ error: 'Comentário não encontrado.' });
    return;
  }

  try {
    const result = await Comment.updateOne(
      { _id: req.params.id, userId, isDeleted: false },
      { $set: { isDeleted: true, content: 'Comentário removido.', userId: null } }
    );
    if (result.matchedCount === 0) {
      res.status(404).json({ error: 'Comentário não encontrado.' });
      return;
    }
    res.status(204).end();
  } catch (error) {
    console.error('Erro ao excluir comentário:', error);
    res.status(500).json({ error: 'Erro interno ao excluir comentário.' });
  }
}
