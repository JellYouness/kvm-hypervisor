import { Router } from 'express';
import { loginController, refreshController } from '../controllers/authController';

const router = Router();

/**
 * POST /auth/login
 * Login endpoint
 */
router.post('/login', loginController);

/**
 * POST /auth/refresh
 * Refresh token endpoint
 */
router.post('/refresh', refreshController);

export default router;

