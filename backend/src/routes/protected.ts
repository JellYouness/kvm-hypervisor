import { Router, Request, Response } from 'express';
import { authenticate, requireAdmin } from '../middlewares/auth';

const router = Router();

// All routes in this file require authentication
router.use(authenticate);

/**
 * GET /api/protected/profile
 * Get current user profile (requires authentication)
 */
router.get('/profile', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    data: {
      user: req.user,
      message: 'This is a protected route',
    },
  });
});

/**
 * GET /api/protected/admin
 * Admin-only route (requires admin role)
 */
router.get('/admin', requireAdmin, (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    data: {
      user: req.user,
      message: 'This is an admin-only route',
    },
  });
});

export default router;

