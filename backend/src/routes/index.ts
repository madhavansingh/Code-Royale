import { Router } from 'express';
import authRoutes from './auth';
import problemRoutes from './problems';

const router = Router();

router.use('/auth', authRoutes);
router.use('/problems', problemRoutes);

export default router;
