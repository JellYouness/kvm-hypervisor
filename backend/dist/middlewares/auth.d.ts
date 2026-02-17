import { Request, Response, NextFunction } from 'express';
import { TokenPayload } from '../utils/jwt';
import { UserRole } from '@prisma/client';
declare global {
    namespace Express {
        interface Request {
            user?: TokenPayload;
        }
    }
}
/**
 * Middleware to authenticate requests using JWT access token
 * Adds user data to req.user if token is valid
 */
export declare const authenticate: (req: Request, _res: Response, next: NextFunction) => void;
/**
 * Middleware to check if user has required role
 * Must be used after authenticate middleware
 */
export declare const authorize: (...allowedRoles: UserRole[]) => (req: Request, _res: Response, next: NextFunction) => void;
/**
 * Convenience middleware for admin-only routes
 */
export declare const requireAdmin: (req: Request, _res: Response, next: NextFunction) => void;
/**
 * Convenience middleware for any authenticated user (admin or viewer)
 */
export declare const requireAuth: (req: Request, _res: Response, next: NextFunction) => void;
//# sourceMappingURL=auth.d.ts.map