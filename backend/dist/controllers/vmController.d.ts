import { Request, Response, NextFunction } from "express";
/**
 * GET /api/vms
 * List all VMs
 */
export declare const listVMsController: (_req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * GET /api/vms/:id
 * Get VM by ID
 */
export declare const getVMController: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * POST /api/vms/:id/start
 * Start VM
 */
export declare const startVMController: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * POST /api/vms/:id/stop
 * Stop VM
 */
export declare const stopVMController: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * POST /api/vms/:id/reboot
 * Reboot VM
 */
export declare const rebootVMController: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * POST /api/vms/:id/suspend
 * Suspend VM
 */
export declare const suspendVMController: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * POST /api/vms/:id/resume
 * Resume VM
 */
export declare const resumeVMController: (req: Request, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=vmController.d.ts.map