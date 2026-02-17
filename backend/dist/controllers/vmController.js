"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resumeVMController = exports.suspendVMController = exports.rebootVMController = exports.stopVMController = exports.startVMController = exports.getVMController = exports.listVMsController = void 0;
const libvirtService_1 = require("../services/libvirtService");
const client_1 = require("@prisma/client");
const logger_1 = require("../utils/logger");
const sockets_1 = require("../sockets");
const prisma = new client_1.PrismaClient();
/**
 * GET /api/vms
 * List all VMs
 */
const listVMsController = async (_req, res, next) => {
    try {
        const vms = await (0, libvirtService_1.listVMs)();
        // Sync with database
        await Promise.all(vms.map(async (vm) => {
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
            }
            catch (error) {
                logger_1.logger.error(`Failed to sync VM ${vm.name} to database`, error);
            }
        }));
        res.status(200).json({
            success: true,
            data: vms,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.listVMsController = listVMsController;
/**
 * GET /api/vms/:id
 * Get VM by ID
 */
const getVMController = async (req, res, next) => {
    try {
        const { id } = req.params;
        const vmId = Array.isArray(id) ? id[0] : id;
        if (!vmId) {
            const error = new Error("VM ID is required");
            error.statusCode = 400;
            throw error;
        }
        const vm = await (0, libvirtService_1.getVM)(vmId);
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
        }
        catch (error) {
            logger_1.logger.error(`Failed to sync VM ${vm.name} to database`, error);
        }
        res.status(200).json({
            success: true,
            data: vm,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.getVMController = getVMController;
/**
 * POST /api/vms/:id/start
 * Start VM
 */
const startVMController = async (req, res, next) => {
    try {
        const { id } = req.params;
        const vmId = Array.isArray(id) ? id[0] : id;
        if (!vmId) {
            const error = new Error("VM ID is required");
            error.statusCode = 400;
            throw error;
        }
        await (0, libvirtService_1.startVM)(vmId);
        // Get updated VM state and emit change
        try {
            const updatedVM = await (0, libvirtService_1.getVM)(vmId);
            (0, sockets_1.emitVMStateChange)({
                ...updatedVM,
                timestamp: new Date().toISOString(),
            });
        }
        catch (error) {
            logger_1.logger.error("Failed to get VM state after start", error);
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
            }
            catch (error) {
                logger_1.logger.error("Failed to log VM start action", error);
            }
        }
        res.status(200).json({
            success: true,
            message: `VM ${vmId} started successfully`,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.startVMController = startVMController;
/**
 * POST /api/vms/:id/stop
 * Stop VM
 */
const stopVMController = async (req, res, next) => {
    try {
        const { id } = req.params;
        const vmId = Array.isArray(id) ? id[0] : id;
        if (!vmId) {
            const error = new Error("VM ID is required");
            error.statusCode = 400;
            throw error;
        }
        await (0, libvirtService_1.stopVM)(vmId);
        // Get updated VM state and emit change
        try {
            const updatedVM = await (0, libvirtService_1.getVM)(vmId);
            (0, sockets_1.emitVMStateChange)({
                ...updatedVM,
                timestamp: new Date().toISOString(),
            });
        }
        catch (error) {
            logger_1.logger.error("Failed to get VM state after stop", error);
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
            }
            catch (error) {
                logger_1.logger.error("Failed to log VM stop action", error);
            }
        }
        res.status(200).json({
            success: true,
            message: `VM ${vmId} stopped successfully`,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.stopVMController = stopVMController;
/**
 * POST /api/vms/:id/reboot
 * Reboot VM
 */
const rebootVMController = async (req, res, next) => {
    try {
        const { id } = req.params;
        const vmId = Array.isArray(id) ? id[0] : id;
        if (!vmId) {
            const error = new Error("VM ID is required");
            error.statusCode = 400;
            throw error;
        }
        await (0, libvirtService_1.rebootVM)(vmId);
        // Get updated VM state and emit change (after a short delay to allow reboot to start)
        setTimeout(async () => {
            try {
                const updatedVM = await (0, libvirtService_1.getVM)(vmId);
                (0, sockets_1.emitVMStateChange)({
                    ...updatedVM,
                    timestamp: new Date().toISOString(),
                });
            }
            catch (error) {
                logger_1.logger.error("Failed to get VM state after reboot", error);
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
            }
            catch (error) {
                logger_1.logger.error("Failed to log VM reboot action", error);
            }
        }
        res.status(200).json({
            success: true,
            message: `VM ${vmId} rebooted successfully`,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.rebootVMController = rebootVMController;
/**
 * POST /api/vms/:id/suspend
 * Suspend VM
 */
const suspendVMController = async (req, res, next) => {
    try {
        const { id } = req.params;
        const vmId = Array.isArray(id) ? id[0] : id;
        if (!vmId) {
            const error = new Error("VM ID is required");
            error.statusCode = 400;
            throw error;
        }
        await (0, libvirtService_1.suspendVM)(vmId);
        // Get updated VM state and emit change
        try {
            const updatedVM = await (0, libvirtService_1.getVM)(vmId);
            (0, sockets_1.emitVMStateChange)({
                ...updatedVM,
                timestamp: new Date().toISOString(),
            });
        }
        catch (error) {
            logger_1.logger.error("Failed to get VM state after suspend", error);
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
            }
            catch (error) {
                logger_1.logger.error("Failed to log VM suspend action", error);
            }
        }
        res.status(200).json({
            success: true,
            message: `VM ${vmId} suspended successfully`,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.suspendVMController = suspendVMController;
/**
 * POST /api/vms/:id/resume
 * Resume VM
 */
const resumeVMController = async (req, res, next) => {
    try {
        const { id } = req.params;
        const vmId = Array.isArray(id) ? id[0] : id;
        if (!vmId) {
            const error = new Error("VM ID is required");
            error.statusCode = 400;
            throw error;
        }
        await (0, libvirtService_1.resumeVM)(vmId);
        // Get updated VM state and emit change
        try {
            const updatedVM = await (0, libvirtService_1.getVM)(vmId);
            (0, sockets_1.emitVMStateChange)({
                ...updatedVM,
                timestamp: new Date().toISOString(),
            });
        }
        catch (error) {
            logger_1.logger.error("Failed to get VM state after resume", error);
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
            }
            catch (error) {
                logger_1.logger.error("Failed to log VM resume action", error);
            }
        }
        res.status(200).json({
            success: true,
            message: `VM ${vmId} resumed successfully`,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.resumeVMController = resumeVMController;
//# sourceMappingURL=vmController.js.map