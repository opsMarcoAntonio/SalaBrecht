import { Router } from 'express';
import {
  createComment,
  deleteReview,
  getReviewThread,
  updateReview,
} from '../controllers/forumController';
import { authMiddleware } from '../middlewares/authMiddleware';

const router = Router();

router.use(authMiddleware);
router.get('/:id', getReviewThread);
router.put('/:id', updateReview);
router.delete('/:id', deleteReview);
router.post('/:id/comments', createComment);

export default router;
