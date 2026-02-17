"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAuth = exports.requireAdmin = exports.authorize = exports.authenticate = void 0;
const jwt_1 = require("../utils/jwt");
const client_1 = require("@prisma/client");
/**
 * Middleware to authenticate requests using JWT access token
 * Adds user data to req.user if token is valid
 */
const authenticate = (req, _res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            const error = new Error('Authorization header missing or invalid');
            error.statusCode = 401;
            throw error;
        }
        const token = authHeader.substring(7); // Remove 'Bearer ' prefix
        try {
            const payload = (0, jwt_1.verifyAccessToken)(token);
            req.user = payload;
            next();
        }
        catch (error) {
            const authError = new Error('Invalid or expired token');
            authError.statusCode = 401;
            throw authError;
        }
    }
    catch (error) {
        next(error);
    }
};
exports.authenticate = authenticate;
/**
 * Middleware to check if user has required role
 * Must be used after authenticate middleware
 */
const authorize = (...allowedRoles) => {
    return (req, _res, next) => {
        try {
            if (!req.user) {
                const error = new Error('Authentication required');
                error.statusCode = 401;
                throw error;
            }
            if (!allowedRoles.includes(req.user.role)) {
                const error = new Error('Insufficient permissions');
                error.statusCode = 403;
                throw error;
            }
            next();
        }
        catch (error) {
            next(error);
        }
    };
};
exports.authorize = authorize;
/**
 * Convenience middleware for admin-only routes
 */
exports.requireAdmin = (0, exports.authorize)(client_1.UserRole.admin);
/**
 * Convenience middleware for any authenticated user (admin or viewer)
 */
exports.requireAuth = exports.authenticate;
//# sourceMappingURL=auth.js.map