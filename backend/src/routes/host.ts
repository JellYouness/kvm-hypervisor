import { Router } from "express";
import { getHostStatusController } from "../controllers/hostController";
import { authenticate } from "../middlewares/auth";

const router = Router();

// Host monitoring routes require authentication
router.use(authenticate);

/**
 * GET /api/host/status
 * Get host system metrics (requires authentication)
 */
router.get("/status", getHostStatusController);

export default router;

