import { PrismaClient, UserRole } from '@prisma/client';
import bcrypt from 'bcrypt';
import { generateTokenPair, generateAccessToken, verifyRefreshToken, TokenPair } from '../utils/jwt';

const prisma = new PrismaClient();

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
export const login = async (credentials: LoginCredentials): Promise<AuthResult> => {
  const { username, password } = credentials;

  // Find user by username
  const user = await prisma.user.findUnique({
    where: { username },
  });

  if (!user) {
    throw new Error('Invalid credentials');
  }

  // Verify password
  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new Error('Invalid credentials');
  }

  // Generate tokens
  const tokens = generateTokenPair({
    userId: user.id,
    username: user.username,
    role: user.role,
  });

  return {
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
    },
    tokens,
  };
};

/**
 * Refresh access token using refresh token
 */
export const refreshAccessToken = async (refreshToken: string): Promise<{ accessToken: string }> => {
  // Verify refresh token
  const payload = verifyRefreshToken(refreshToken);

  // Verify user still exists
  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
  });

  if (!user) {
    throw new Error('User not found');
  }

  // Generate new access token
  const accessToken = generateAccessToken({
    userId: user.id,
    username: user.username,
    role: user.role,
  });

  return { accessToken };
};

