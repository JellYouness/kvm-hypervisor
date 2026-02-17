import { UserRole } from '@prisma/client';
import { TokenPair } from '../utils/jwt';
export interface LoginCredentials {
    username: string;
    password: string;
}
export interface AuthResult {
    user: {
        id: string;
        username: string;
        email: string;
        role: UserRole;
    };
    tokens: TokenPair;
}
/**
 * Authenticate user with username and password
 */
export declare const login: (credentials: LoginCredentials) => Promise<AuthResult>;
/**
 * Refresh access token using refresh token
 */
export declare const refreshAccessToken: (refreshToken: string) => Promise<{
    accessToken: string;
}>;
//# sourceMappingURL=authService.d.ts.map