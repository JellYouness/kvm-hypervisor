import { UserRole } from '@prisma/client';
export interface TokenPayload {
    userId: string;
    username: string;
    role: UserRole;
}
export interface TokenPair {
    accessToken: string;
    refreshToken: string;
}
/**
 * Generate access token
 */
export declare const generateAccessToken: (payload: TokenPayload) => string;
/**
 * Generate refresh token
 */
export declare const generateRefreshToken: (payload: TokenPayload) => string;
/**
 * Generate both access and refresh tokens
 */
export declare const generateTokenPair: (payload: TokenPayload) => TokenPair;
/**
 * Verify access token
 */
export declare const verifyAccessToken: (token: string) => TokenPayload;
/**
 * Verify refresh token
 */
export declare const verifyRefreshToken: (token: string) => TokenPayload;
//# sourceMappingURL=jwt.d.ts.map