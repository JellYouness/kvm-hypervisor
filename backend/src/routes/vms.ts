import { Router } from "express";
import {
  listVMsController,
  getVMController,
  startVMController,
  stopVMController,
  rebootVMController,
  suspendVMController,
  resumeVMController,
} from "../controllers/vmController";
import { authenticate, requireAdmin } from "../middlewares/auth";

const router = Router();

// All VM routes require authentication
router.use(authenticate);

/**
 * GET /api/vms
 * List all VMs (requires authentication)
 */
router.get("/", listVMsController);

/**
 * GET /api/vms/:id
 * Get VM by ID (requires authentication)
 */
router.get("/:id", getVMController);

/**
 * POST /api/vms/:id/start
 * Start VM (requires admin role)
 */
router.post("/:id/start", requireAdmin, startVMController);

/**
 * POST /api/vms/:id/stop
 * Stop VM (requires admin role)
 */
router.post("/:id/stop", requireAdmin, stopVMController);

/**
 * POST /api/vms/:id/reboot
 * Reboot VM (requires admin role)
 */
router.post("/:id/reboot", requireAdmin, rebootVMController);

/**
 * POST /api/vms/:id/suspend
 * Suspend VM (requires admin role)
 */
router.post("/:id/suspend", requireAdmin, suspendVMController);

/**
 * POST /api/vms/:id/resume
 * Resume VM (requires admin role)
 */
router.post("/:id/resume", requireAdmin, resumeVMController);

export default router;

