"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const hostController_1 = require("../controllers/hostController");
const auth_1 = require("../middlewares/auth");
const router = (0, express_1.Router)();
// Host monitoring routes require authentication
router.use(auth_1.authenticate);
/**
 * GET /api/host/status
 * Get host system metrics (requires authentication)
 */
router.get("/status", hostController_1.getHostStatusController);
exports.default = router;
//# sourceMappingURL=host.js.map