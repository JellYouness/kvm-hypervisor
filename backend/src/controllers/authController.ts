import { Request, Response, NextFunction } from 'express';
import { login, refreshAccessToken } from '../services/authService';
import { AppError } from '../middlewares/errorHandler';

/**
 * POST /auth/login
 * Login with username and password
 */
export const loginController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      const error: AppError = new Error('Username and password are required');
      error.statusCode = 400;
      throw error;
    }

    const result = await login({ username, password });

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /auth/refresh
 * Refresh access token using refresh token
 */
export const refreshController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      const error: AppError = new Error('Refresh token is required');
      error.statusCode = 400;
      throw error;
    }

    const result = await refreshAccessToken(refreshToken);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

