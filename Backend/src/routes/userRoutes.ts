import { Router } from 'express';
import { getProfile, updateOwnProfile } from '../controllers/userController';
import { authMiddleware } from '../middlewares/authMiddleware';

const router = Router();

router.use(authMiddleware);
router.put('/me', updateOwnProfile);
router.get('/:id', getProfile);

export default router;
