"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authController_1 = require("../controllers/authController");
const router = (0, express_1.Router)();
/**
 * POST /auth/login
 * Login endpoint
 */
router.post('/login', authController_1.loginController);
/**
 * POST /auth/refresh
 * Refresh token endpoint
 */
router.post('/refresh', authController_1.refreshController);
exports.default = router;
//# sourceMappingURL=auth.js.map