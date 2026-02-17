import { Request, Response, NextFunction } from 'express';
/**
 * POST /auth/login
 * Login with username and password
 */
export declare const loginController: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * POST /auth/refresh
 * Refresh access token using refresh token
 */
export declare const refreshController: (req: Request, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=authController.d.ts.map