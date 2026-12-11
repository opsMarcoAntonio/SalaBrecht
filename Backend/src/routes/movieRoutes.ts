import { Router } from 'express';
import { listMovies, getMovieById } from '../controllers/movieController';
import {
  getMovieInteraction,
  rateMovie,
  removeMovieRating,
  toggleWatched,
} from '../controllers/interactionController';
import { createMovieReview, listMovieReviews } from '../controllers/forumController';
import { authMiddleware } from '../middlewares/authMiddleware';

const router = Router();

router.use(authMiddleware);
router.get('/', listMovies);
router.get('/:id', getMovieById);
router.get('/:id/me', getMovieInteraction);
router.post('/:id/watch', toggleWatched);
router.put('/:id/rating', rateMovie);
router.delete('/:id/rating', removeMovieRating);
router.get('/:id/reviews', listMovieReviews);
router.post('/:id/reviews', createMovieReview);

export default router;