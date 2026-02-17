"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.refreshAccessToken = exports.login = void 0;
const client_1 = require("@prisma/client");
const bcrypt_1 = __importDefault(require("bcrypt"));
const jwt_1 = require("../utils/jwt");
const prisma = new client_1.PrismaClient();
/**
 * Authenticate user with username and password
 */
const login = async (credentials) => {
    const { username, password } = credentials;
    // Find user by username
    const user = await prisma.user.findUnique({
        where: { username },
    });
    if (!user) {
        throw new Error('Invalid credentials');
    }
    // Verify password
    const isPasswordValid = await bcrypt_1.default.compare(password, user.passwordHash);
    if (!isPasswordValid) {
        throw new Error('Invalid credentials');
    }
    // Generate tokens
    const tokens = (0, jwt_1.generateTokenPair)({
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
exports.login = login;
/**
 * Refresh access token using refresh token
 */
const refreshAccessToken = async (refreshToken) => {
    // Verify refresh token
    const payload = (0, jwt_1.verifyRefreshToken)(refreshToken);
    // Verify user still exists
    const user = await prisma.user.findUnique({
        where: { id: payload.userId },
    });
    if (!user) {
        throw new Error('User not found');
    }
    // Generate new access token
    const accessToken = (0, jwt_1.generateAccessToken)({
        userId: user.id,
        username: user.username,
        role: user.role,
    });
    return { accessToken };
};
exports.refreshAccessToken = refreshAccessToken;
//# sourceMappingURL=authService.js.map