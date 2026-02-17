import { Request, Response, NextFunction } from "express";
import {
  listVMs,
  getVM,
  startVM,
  stopVM,
  rebootVM,
  suspendVM,
  resumeVM,
} from "../services/libvirtService";
import { AppError } from "../middlewares/errorHandler";
import { PrismaClient } from "@prisma/client";
import { logger } from "../utils/logger";
import { emitVMStateChange } from "../sockets";

const prisma = new PrismaClient();

/**
 * GET /api/vms
 * List all VMs
 */
export const listVMsController = async (
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const vms = await listVMs();

    // If no VMs and virsh not available, return empty array with info
    if (vms.length === 0) {
      res.status(200).json({
        success: true,
        data: [],
        message:
          "No virtual machines found. Note: This application requires a Linux system with KVM/libvirt installed.",
      });
      return;
    }

    // Sync with database
    await Promise.all(
      vms.map(async (vm) => {
        try {
          await prisma.virtualMachine.upsert({
            where: { name: vm.name },
            update: {
              state: vm.state,
              cpu: vm.cpu,
              ram: vm.ram,
              disk: vm.disk,
              ipAddress: vm.ipAddress,
            },
            create: {
              id: vm.id,
              name: vm.name,
              state: vm.state,
              cpu: vm.cpu,
              ram: vm.ram,
              disk: vm.disk,
              ipAddress: vm.ipAddress,
            },
          });
        } catch (error) {
          logger.error(`Failed to sync VM ${vm.name} to database`, error);
        }
      }),
    );

    res.status(200).json({
      success: true,
      data: vms,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/vms/:id
 * Get VM by ID
 */
export const getVMController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { id } = req.params;
    const vmId = Array.isArray(id) ? id[0] : id;

    if (!vmId) {
      const error: AppError = new Error("VM ID is required");
      error.statusCode = 400;
      throw error;
    }

    const vm = await getVM(vmId);

    // Sync with database
    try {
      await prisma.virtualMachine.upsert({
        where: { name: vm.name },
        update: {
          state: vm.state,
          cpu: vm.cpu,
          ram: vm.ram,
          disk: vm.disk,
          ipAddress: vm.ipAddress,
        },
        create: {
          id: vm.id,
          name: vm.name,
          state: vm.state,
          cpu: vm.cpu,
          ram: vm.ram,
          disk: vm.disk,
          ipAddress: vm.ipAddress,
        },
      });
    } catch (error) {
      logger.error(`Failed to sync VM ${vm.name} to database`, error);
    }

    res.status(200).json({
      success: true,
      data: vm,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/vms/:id/start
 * Start VM
 */
export const startVMController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { id } = req.params;
    const vmId = Array.isArray(id) ? id[0] : id;

    if (!vmId) {
      const error: AppError = new Error("VM ID is required");
      error.statusCode = 400;
      throw error;
    }

    await startVM(vmId);

    // Get updated VM state and emit change
    try {
      const updatedVM = await getVM(vmId);
      emitVMStateChange({
        ...updatedVM,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      logger.error("Failed to get VM state after start", error);
    }

    // Log action
    if (req.user) {
      try {
        await prisma.log.create({
          data: {
            userId: req.user.userId,
            action: "vm_start",
            target: vmId,
          },
        });
      } catch (error) {
        logger.error("Failed to log VM start action", error);
      }
    }

    res.status(200).json({
      success: true,
      message: `VM ${vmId} started successfully`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/vms/:id/stop
 * Stop VM
 */
export const stopVMController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { id } = req.params;
    const vmId = Array.isArray(id) ? id[0] : id;

    if (!vmId) {
      const error: AppError = new Error("VM ID is required");
      error.statusCode = 400;
      throw error;
    }

    const uri = await getConnectionUriFromRequest(req);
    await stopVM(vmId, uri ? { uri } : undefined);

    // Get updated VM state and emit change
    try {
      const updatedVM = await getVM(vmId, uri ? { uri } : undefined);
      emitVMStateChange({
        ...updatedVM,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      logger.error("Failed to get VM state after stop", error);
    }

    // Log action
    if (req.user) {
      try {
        await prisma.log.create({
          data: {
            userId: req.user.userId,
            action: "vm_stop",
            target: vmId,
          },
        });
      } catch (error) {
        logger.error("Failed to log VM stop action", error);
      }
    }

    res.status(200).json({
      success: true,
      message: `VM ${vmId} stopped successfully`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/vms/:id/reboot
 * Reboot VM
 */
export const rebootVMController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { id } = req.params;
    const vmId = Array.isArray(id) ? id[0] : id;

    if (!vmId) {
      const error: AppError = new Error("VM ID is required");
      error.statusCode = 400;
      throw error;
    }

    await rebootVM(vmId);

    // Get updated VM state and emit change (after a short delay to allow reboot to start)
    setTimeout(async () => {
      try {
        const updatedVM = await getVM(vmId);
        emitVMStateChange({
          ...updatedVM,
          timestamp: new Date().toISOString(),
        });
      } catch (error) {
        logger.error("Failed to get VM state after reboot", error);
      }
    }, 2000);

    // Log action
    if (req.user) {
      try {
        await prisma.log.create({
          data: {
            userId: req.user.userId,
            action: "vm_reboot",
            target: vmId,
          },
        });
      } catch (error) {
        logger.error("Failed to log VM reboot action", error);
      }
    }

    res.status(200).json({
      success: true,
      message: `VM ${vmId} rebooted successfully`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/vms/:id/suspend
 * Suspend VM
 */
export const suspendVMController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { id } = req.params;
    const vmId = Array.isArray(id) ? id[0] : id;

    if (!vmId) {
      const error: AppError = new Error("VM ID is required");
      error.statusCode = 400;
      throw error;
    }

    const uri = await getConnectionUriFromRequest(req);
    await suspendVM(vmId, uri ? { uri } : undefined);

    // Get updated VM state and emit change
    try {
      const updatedVM = await getVM(vmId, uri ? { uri } : undefined);
      emitVMStateChange({
        ...updatedVM,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      logger.error("Failed to get VM state after suspend", error);
    }

    // Log action
    if (req.user) {
      try {
        await prisma.log.create({
          data: {
            userId: req.user.userId,
            action: "vm_suspend",
            target: vmId,
          },
        });
      } catch (error) {
        logger.error("Failed to log VM suspend action", error);
      }
    }

    res.status(200).json({
      success: true,
      message: `VM ${vmId} suspended successfully`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/vms/:id/resume
 * Resume VM
 */
export const resumeVMController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { id } = req.params;
    const vmId = Array.isArray(id) ? id[0] : id;

    if (!vmId) {
      const error: AppError = new Error("VM ID is required");
      error.statusCode = 400;
      throw error;
    }

    await resumeVM(vmId);

    // Get updated VM state and emit change
    try {
      const updatedVM = await getVM(vmId);
      emitVMStateChange({
        ...updatedVM,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      logger.error("Failed to get VM state after resume", error);
    }

    // Log action
    if (req.user) {
      try {
        await prisma.log.create({
          data: {
            userId: req.user.userId,
            action: "vm_resume",
            target: vmId,
          },
        });
      } catch (error) {
        logger.error("Failed to log VM resume action", error);
      }
    }

    res.status(200).json({
      success: true,
      message: `VM ${vmId} resumed successfully`,
    });
  } catch (error) {
    next(error);
  }
};
