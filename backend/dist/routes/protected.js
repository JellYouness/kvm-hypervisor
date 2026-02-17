"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middlewares/auth");
const router = (0, express_1.Router)();
// All routes in this file require authentication
router.use(auth_1.authenticate);
/**
 * GET /api/protected/profile
 * Get current user profile (requires authentication)
 */
router.get('/profile', (req, res) => {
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
router.get('/admin', auth_1.requireAdmin, (req, res) => {
    res.status(200).json({
        success: true,
        data: {
            user: req.user,
            message: 'This is an admin-only route',
        },
    });
});
exports.default = router;
//# sourceMappingURL=protected.js.map