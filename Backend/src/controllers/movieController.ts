import { Request, Response } from 'express';
import { Movie } from '../models/Movie';

export async function listMovies(_req: Request, res: Response): Promise<void> {
  try {
    const movies = await Movie.find().sort({ title: 1 }).lean();
    res.json(movies);
  } catch (error) {
    console.error('Erro ao listar filmes:', error);
    res.status(500).json({ error: 'Erro interno ao listar filmes.' });
  }
}

export async function getMovieById(req: Request, res: Response): Promise<void> {
  try {
    const movie = await Movie.findById(req.params.id).lean();
    if (!movie) {
      res.status(404).json({ error: 'Filme não encontrado.' });
      return;
    }

    res.json(movie);
  } catch (error) {
    console.error('Erro ao buscar filme:', error);
    res.status(500).json({ error: 'Erro interno ao buscar filme.' });
  }
}
