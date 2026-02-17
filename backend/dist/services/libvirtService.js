"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resumeVM = exports.suspendVM = exports.rebootVM = exports.stopVM = exports.startVM = exports.getVMState = exports.getVM = exports.listVMs = void 0;
const child_process_1 = require("child_process");
const util_1 = require("util");
const env_1 = require("../config/env");
const logger_1 = require("../utils/logger");
const client_1 = require("@prisma/client");
const execAsync = (0, util_1.promisify)(child_process_1.exec);
/**
 * Execute virsh command and return output
 */
const executeVirsh = async (command, timeout = env_1.config.libvirt.timeout) => {
    const fullCommand = `${env_1.config.libvirt.virshPath} -c ${env_1.config.libvirt.uri} ${command}`;
    logger_1.logger.debug(`Executing virsh command: ${fullCommand}`);
    try {
        const { stdout, stderr } = await execAsync(fullCommand, {
            timeout,
            maxBuffer: 10 * 1024 * 1024, // 10MB buffer
        });
        if (stderr && !stdout) {
            const error = new Error(`virsh command failed: ${stderr}`);
            error.stderr = stderr;
            throw error;
        }
        return stdout.trim();
    }
    catch (error) {
        const execError = error;
        logger_1.logger.error(`virsh command failed: ${fullCommand}`, error);
        const libvirtError = new Error(execError.message || "Libvirt operation failed");
        libvirtError.code = execError.code;
        libvirtError.stderr = execError.stderr;
        throw libvirtError;
    }
};
/**
 * Parse VM state from virsh output
 */
const parseVMState = (stateString) => {
    const state = stateString.toLowerCase().trim();
    switch (state) {
        case "running":
        case "r":
            return client_1.VMState.running;
        case "idle":
        case "paused":
        case "p":
            return client_1.VMState.paused;
        case "shut off":
        case "shutoff":
        case "shut":
        case "inactive":
            return client_1.VMState.stopped;
        case "suspended":
        case "s":
            return client_1.VMState.suspended;
        default:
            return client_1.VMState.unknown;
    }
};
/**
 * Get VM information from virsh dominfo
 */
const getVMInfoFromDomInfo = async (vmName) => {
    try {
        const output = await executeVirsh(`dominfo ${vmName}`);
        const info = { name: vmName };
        // Parse dominfo output
        const lines = output.split("\n");
        for (const line of lines) {
            const [key, ...valueParts] = line.split(":").map((s) => s.trim());
            const value = valueParts.join(":").trim();
            switch (key) {
                case "State":
                    info.state = parseVMState(value);
                    break;
                case "CPU(s)":
                    info.cpu = parseInt(value, 10) || 0;
                    break;
                case "Max memory":
                    // Convert from KiB to MB
                    const memoryKiB = parseInt(value.replace(/\s*KiB.*/, ""), 10) || 0;
                    info.ram = Math.floor(memoryKiB / 1024);
                    break;
            }
        }
        return info;
    }
    catch (error) {
        logger_1.logger.error(`Failed to get VM info for ${vmName}`, error);
        throw error;
    }
};
/**
 * Get VM disk size (approximate)
 */
const getVMDiskSize = async (vmName) => {
    try {
        // Get disk information from domblklist
        // This is a simplified version - in production you'd parse the actual disk paths
        // and use qemu-img to get disk sizes
        // For now, return 0 if we can't determine
        await executeVirsh(`domblklist ${vmName} --details`);
        return 0;
    }
    catch (error) {
        logger_1.logger.debug(`Could not determine disk size for ${vmName}`, error);
        return 0;
    }
};
/**
 * Get VM IP address (if available)
 */
const getVMIPAddress = async (vmName) => {
    try {
        // Try to get IP from domifaddr
        const output = await executeVirsh(`domifaddr ${vmName}`, 5000);
        // Parse IP from output (format: "name    mac    protocol    address")
        const lines = output.split("\n").filter((line) => line.trim());
        for (const line of lines) {
            const parts = line.trim().split(/\s+/);
            if (parts.length >= 4 && parts[2] === "ipv4") {
                return parts[3].split("/")[0]; // Remove CIDR notation
            }
        }
    }
    catch (error) {
        logger_1.logger.debug(`Could not determine IP address for ${vmName}`, error);
    }
    return undefined;
};
/**
 * List all VMs
 */
const listVMs = async () => {
    try {
        logger_1.logger.info("Listing all VMs");
        // Get list of all domains (VMs)
        const output = await executeVirsh("list --all --name");
        if (!output.trim()) {
            logger_1.logger.info("No VMs found");
            return [];
        }
        const vmNames = output
            .split("\n")
            .map((name) => name.trim())
            .filter((name) => name.length > 0);
        logger_1.logger.debug(`Found ${vmNames.length} VMs: ${vmNames.join(", ")}`);
        // Get detailed info for each VM
        const vmPromises = vmNames.map(async (name) => {
            try {
                const info = await getVMInfoFromDomInfo(name);
                const disk = await getVMDiskSize(name);
                const ipAddress = await getVMIPAddress(name);
                // Generate a deterministic ID from name (or use UUID if available)
                const id = name; // In production, you might want to get UUID from virsh
                return {
                    id,
                    name,
                    state: info.state || client_1.VMState.unknown,
                    cpu: info.cpu || 0,
                    ram: info.ram || 0,
                    disk,
                    ipAddress,
                };
            }
            catch (error) {
                logger_1.logger.error(`Failed to get info for VM ${name}`, error);
                // Return minimal info if detailed fetch fails
                return {
                    id: name,
                    name,
                    state: client_1.VMState.unknown,
                    cpu: 0,
                    ram: 0,
                    disk: 0,
                };
            }
        });
        const vms = await Promise.all(vmPromises);
        logger_1.logger.info(`Successfully listed ${vms.length} VMs`);
        return vms;
    }
    catch (error) {
        logger_1.logger.error("Failed to list VMs", error);
        throw new Error(`Failed to list VMs: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
};
exports.listVMs = listVMs;
/**
 * Get VM by name or ID
 */
const getVM = async (vmId) => {
    try {
        logger_1.logger.info(`Getting VM info for: ${vmId}`);
        const info = await getVMInfoFromDomInfo(vmId);
        const disk = await getVMDiskSize(vmId);
        const ipAddress = await getVMIPAddress(vmId);
        const vm = {
            id: vmId,
            name: vmId,
            state: info.state || client_1.VMState.unknown,
            cpu: info.cpu || 0,
            ram: info.ram || 0,
            disk,
            ipAddress,
        };
        logger_1.logger.info(`Successfully retrieved VM info for: ${vmId}`);
        return vm;
    }
    catch (error) {
        logger_1.logger.error(`Failed to get VM ${vmId}`, error);
        throw new Error(`Failed to get VM: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
};
exports.getVM = getVM;
/**
 * Get VM state
 */
const getVMState = async (vmId) => {
    try {
        const output = await executeVirsh(`dominfo ${vmId}`);
        const lines = output.split("\n");
        for (const line of lines) {
            if (line.startsWith("State:")) {
                const stateString = line.split(":")[1]?.trim() || "";
                return parseVMState(stateString);
            }
        }
        return client_1.VMState.unknown;
    }
    catch (error) {
        logger_1.logger.error(`Failed to get VM state for ${vmId}`, error);
        throw new Error(`Failed to get VM state: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
};
exports.getVMState = getVMState;
/**
 * Start VM
 */
const startVM = async (vmId) => {
    try {
        logger_1.logger.info(`Starting VM: ${vmId}`);
        await executeVirsh(`start ${vmId}`);
        logger_1.logger.info(`Successfully started VM: ${vmId}`);
    }
    catch (error) {
        logger_1.logger.error(`Failed to start VM ${vmId}`, error);
        throw new Error(`Failed to start VM: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
};
exports.startVM = startVM;
/**
 * Stop VM (graceful shutdown)
 */
const stopVM = async (vmId) => {
    try {
        logger_1.logger.info(`Stopping VM: ${vmId}`);
        await executeVirsh(`shutdown ${vmId}`);
        logger_1.logger.info(`Successfully stopped VM: ${vmId}`);
    }
    catch (error) {
        logger_1.logger.error(`Failed to stop VM ${vmId}`, error);
        throw new Error(`Failed to stop VM: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
};
exports.stopVM = stopVM;
/**
 * Reboot VM
 */
const rebootVM = async (vmId) => {
    try {
        logger_1.logger.info(`Rebooting VM: ${vmId}`);
        await executeVirsh(`reboot ${vmId}`);
        logger_1.logger.info(`Successfully rebooted VM: ${vmId}`);
    }
    catch (error) {
        logger_1.logger.error(`Failed to reboot VM ${vmId}`, error);
        throw new Error(`Failed to reboot VM: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
};
exports.rebootVM = rebootVM;
/**
 * Suspend VM
 */
const suspendVM = async (vmId) => {
    try {
        logger_1.logger.info(`Suspending VM: ${vmId}`);
        await executeVirsh(`suspend ${vmId}`);
        logger_1.logger.info(`Successfully suspended VM: ${vmId}`);
    }
    catch (error) {
        logger_1.logger.error(`Failed to suspend VM ${vmId}`, error);
        throw new Error(`Failed to suspend VM: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
};
exports.suspendVM = suspendVM;
/**
 * Resume VM
 */
const resumeVM = async (vmId) => {
    try {
        logger_1.logger.info(`Resuming VM: ${vmId}`);
        await executeVirsh(`resume ${vmId}`);
        logger_1.logger.info(`Successfully resumed VM: ${vmId}`);
    }
    catch (error) {
        logger_1.logger.error(`Failed to resume VM ${vmId}`, error);
        throw new Error(`Failed to resume VM: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
};
exports.resumeVM = resumeVM;
//# sourceMappingURL=libvirtService.js.map