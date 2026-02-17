"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.refreshController = exports.loginController = void 0;
const authService_1 = require("../services/authService");
/**
 * POST /auth/login
 * Login with username and password
 */
const loginController = async (req, res, next) => {
    try {
        const { username, password } = req.body;
        if (!username || !password) {
            const error = new Error('Username and password are required');
            error.statusCode = 400;
            throw error;
        }
        const result = await (0, authService_1.login)({ username, password });
        res.status(200).json({
            success: true,
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.loginController = loginController;
/**
 * POST /auth/refresh
 * Refresh access token using refresh token
 */
const refreshController = async (req, res, next) => {
    try {
        const { refreshToken } = req.body;
        if (!refreshToken) {
            const error = new Error('Refresh token is required');
            error.statusCode = 400;
            throw error;
        }
        const result = await (0, authService_1.refreshAccessToken)(refreshToken);
        res.status(200).json({
            success: true,
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.refreshController = refreshController;
//# sourceMappingURL=authController.js.map