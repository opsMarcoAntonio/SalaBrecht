import { Router } from 'express';
import { listMovies, getMovieById } from '../controllers/movieController';

const router = Router();

router.get('/', listMovies);
router.get('/:id', getMovieById);

export default router;