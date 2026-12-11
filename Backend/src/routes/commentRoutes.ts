import { Router } from 'express';
import { deleteComment, updateComment } from '../controllers/forumController';
import { authMiddleware } from '../middlewares/authMiddleware';

const router = Router();

router.use(authMiddleware);
router.put('/:id', updateComment);
router.delete('/:id', deleteComment);

export default router;
