"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const vmController_1 = require("../controllers/vmController");
const auth_1 = require("../middlewares/auth");
const router = (0, express_1.Router)();
// All VM routes require authentication
router.use(auth_1.authenticate);
/**
 * GET /api/vms
 * List all VMs (requires authentication)
 */
router.get("/", vmController_1.listVMsController);
/**
 * GET /api/vms/:id
 * Get VM by ID (requires authentication)
 */
router.get("/:id", vmController_1.getVMController);
/**
 * POST /api/vms/:id/start
 * Start VM (requires admin role)
 */
router.post("/:id/start", auth_1.requireAdmin, vmController_1.startVMController);
/**
 * POST /api/vms/:id/stop
 * Stop VM (requires admin role)
 */
router.post("/:id/stop", auth_1.requireAdmin, vmController_1.stopVMController);
/**
 * POST /api/vms/:id/reboot
 * Reboot VM (requires admin role)
 */
router.post("/:id/reboot", auth_1.requireAdmin, vmController_1.rebootVMController);
/**
 * POST /api/vms/:id/suspend
 * Suspend VM (requires admin role)
 */
router.post("/:id/suspend", auth_1.requireAdmin, vmController_1.suspendVMController);
/**
 * POST /api/vms/:id/resume
 * Resume VM (requires admin role)
 */
router.post("/:id/resume", auth_1.requireAdmin, vmController_1.resumeVMController);
exports.default = router;
//# sourceMappingURL=vms.js.map