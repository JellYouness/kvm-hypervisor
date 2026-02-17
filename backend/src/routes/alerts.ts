import { Router } from "express";
import {
  getAlertsController,
  getUnresolvedAlertsController,
  resolveAlertController,
} from "../controllers/alertsController";
import { authenticate } from "../middlewares/auth";

const router = Router();

// All alert routes require authentication
router.use(authenticate);

/**
 * GET /api/alerts
 * Get all alerts (optionally filter by resolved status)
 * Query params: ?resolved=false to exclude resolved alerts
 */
router.get("/", getAlertsController);

/**
 * GET /api/alerts/unresolved
 * Get only unresolved alerts
 */
router.get("/unresolved", getUnresolvedAlertsController);

/**
 * POST /api/alerts/:id/resolve
 * Resolve an alert (requires authentication)
 */
router.post("/:id/resolve", resolveAlertController);

export default router;

