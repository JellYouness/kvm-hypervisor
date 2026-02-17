"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const alertsController_1 = require("../controllers/alertsController");
const auth_1 = require("../middlewares/auth");
const router = (0, express_1.Router)();
// All alert routes require authentication
router.use(auth_1.authenticate);
/**
 * GET /api/alerts
 * Get all alerts (optionally filter by resolved status)
 * Query params: ?resolved=false to exclude resolved alerts
 */
router.get("/", alertsController_1.getAlertsController);
/**
 * GET /api/alerts/unresolved
 * Get only unresolved alerts
 */
router.get("/unresolved", alertsController_1.getUnresolvedAlertsController);
/**
 * POST /api/alerts/:id/resolve
 * Resolve an alert (requires authentication)
 */
router.post("/:id/resolve", alertsController_1.resolveAlertController);
exports.default = router;
//# sourceMappingURL=alerts.js.map