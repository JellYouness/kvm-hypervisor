import { exec } from "child_process";
import { promisify } from "util";
import { config } from "../config/env";
import { logger } from "../utils/logger";
import { VMState } from "@prisma/client";

const execAsync = promisify(exec);

export interface VMInfo {
  id: string;
  name: string;
  state: VMState;
  cpu: number;
  ram: number; // in MB
  disk: number; // in GB
  ipAddress?: string;
}

export interface LibvirtError extends Error {
  code?: number;
  stderr?: string;
}

// Track if virsh is available
let virshAvailable: boolean | null = null;
let virshCheckAttempted = false;

/**
 * Check if virsh is available on the system
 */
const checkVirshAvailability = async (): Promise<boolean> => {
  if (!config.libvirt.enabled) {
    return false;
  }

  if (virshCheckAttempted) {
    return virshAvailable ?? false;
  }

  virshCheckAttempted = true;

  try {
    await execAsync(`${config.libvirt.virshPath} --version`, {
      timeout: 5000,
    });
    virshAvailable = true;
    logger.info("virsh is available and ready to use");
    return true;
  } catch (error) {
    virshAvailable = false;
    logger.warn(
      `virsh is not available on this system. VM operations will be disabled. ` +
        `This is expected on Windows or when libvirt is not installed. ` +
        `Set LIBVIRT_ENABLED=false to suppress this warning.`,
    );
    return false;
  }
};

/**
 * Execute virsh command and return output
 */
const executeVirsh = async (
  command: string,
  timeout: number = config.libvirt.timeout,
): Promise<string> => {
  // Check if libvirt is enabled
  if (!config.libvirt.enabled) {
    throw new Error("Libvirt operations are disabled (LIBVIRT_ENABLED=false)");
  }

  // Check if virsh is available (only check once)
  const isAvailable = await checkVirshAvailability();
  if (!isAvailable) {
    throw new Error(
      "virsh command is not available. This application requires a Linux system with KVM/libvirt installed.",
    );
  }

  const fullCommand = `${config.libvirt.virshPath} -c ${config.libvirt.uri} ${command}`;

  logger.debug(`Executing virsh command: ${fullCommand}`);

  try {
    const { stdout, stderr } = await execAsync(fullCommand, {
      timeout,
      maxBuffer: 10 * 1024 * 1024, // 10MB buffer
    });

    if (stderr && !stdout) {
      const error: LibvirtError = new Error(`virsh command failed: ${stderr}`);
      error.stderr = stderr;
      throw error;
    }

    return stdout.trim();
  } catch (error: unknown) {
    const execError = error as {
      code?: number;
      stderr?: string;
      message?: string;
    };

    // Check if it's a "command not found" error
    if (
      execError.stderr?.includes("not recognized") ||
      execError.stderr?.includes("not found") ||
      execError.stderr?.includes("command not found")
    ) {
      virshAvailable = false;
      throw new Error(
        "virsh command is not available. This application requires a Linux system with KVM/libvirt installed.",
      );
    }

    logger.error(`virsh command failed: ${fullCommand}`, error);

    const libvirtError: LibvirtError = new Error(
      execError.message || "Libvirt operation failed",
    );
    libvirtError.code = execError.code;
    libvirtError.stderr = execError.stderr;

    throw libvirtError;
  }
};

/**
 * Parse VM state from virsh output.
 * Virsh can return e.g. "running", "running (idle)", "shut off" - we match by prefix where needed.
 */
const parseVMState = (stateString: string): VMState => {
  const state = stateString.toLowerCase().trim();
  const firstWord = state.split(/\s+/)[0] ?? state;

  // Exact matches first
  switch (state) {
    case "running":
    case "r":
      return VMState.running;
    case "idle":
    case "paused":
    case "p":
      return VMState.paused;
    case "shut off":
    case "shutoff":
    case "shut":
    case "inactive":
      return VMState.stopped;
    case "suspended":
    case "s":
      return VMState.suspended;
    default:
      break;
  }
  // Prefix matches (e.g. "running (idle)", "blocked" for paused)
  if (firstWord === "running" || state.startsWith("running"))
    return VMState.running;
  if (
    firstWord === "paused" ||
    firstWord === "idle" ||
    state.startsWith("paused")
  )
    return VMState.paused;
  if (
    firstWord === "shut" ||
    state.startsWith("shut off") ||
    state.startsWith("shutoff")
  )
    return VMState.stopped;
  if (firstWord === "suspended" || state.startsWith("suspended"))
    return VMState.suspended;
  return VMState.unknown;
};

/**
 * Get VM information from virsh dominfo
 */
const getVMInfoFromDomInfo = async (
  vmName: string,
): Promise<Partial<VMInfo>> => {
  try {
    const output = await executeVirsh(`dominfo ${vmName}`);
    const info: Partial<VMInfo> = { name: vmName };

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
  } catch (error) {
    logger.error(`Failed to get VM info for ${vmName}`, error);
    throw error;
  }
};

/**
 * Get VM disk size (approximate)
 */
const getVMDiskSize = async (vmName: string): Promise<number> => {
  try {
    // Get disk information from domblklist
    // This is a simplified version - in production you'd parse the actual disk paths
    // and use qemu-img to get disk sizes
    // For now, return 0 if we can't determine
    await executeVirsh(`domblklist ${vmName} --details`);
    return 0;
  } catch (error) {
    logger.debug(`Could not determine disk size for ${vmName}`, error);
    return 0;
  }
};

/**
 * Get VM IP address (if available).
 * Only valid for running domains; virsh domifaddr fails with "domain is not running" otherwise.
 */
const getVMIPAddress = async (vmName: string): Promise<string | undefined> => {
  try {
    const output = await executeVirsh(`domifaddr ${vmName}`, 5000);

    // Parse IP from output (format: "name    mac    protocol    address")
    const lines = output.split("\n").filter((line) => line.trim());
    for (const line of lines) {
      const parts = line.trim().split(/\s+/);
      if (parts.length >= 4 && parts[2] === "ipv4") {
        return parts[3].split("/")[0]; // Remove CIDR notation
      }
    }
  } catch (error: unknown) {
    const err = error as { stderr?: string; message?: string };
    const stderr = err.stderr ?? err.message ?? "";
    // Expected when domain is stopped; avoid logging as error
    if (
      stderr.includes("domain is not running") ||
      stderr.includes("Requested operation is not valid")
    ) {
      logger.debug(`VM ${vmName} is not running, no IP available`);
    } else {
      logger.debug(`Could not determine IP address for ${vmName}`, error);
    }
  }

  return undefined;
};

/**
 * List all VMs
 */
export const listVMs = async (): Promise<VMInfo[]> => {
  try {
    logger.info("Listing all VMs");

    // Get list of all domains (VMs)
    const output = await executeVirsh("list --all --name");

    if (!output.trim()) {
      logger.info("No VMs found");
      return [];
    }

    const vmNames = output
      .split("\n")
      .map((name) => name.trim())
      .filter((name) => name.length > 0);

    logger.debug(`Found ${vmNames.length} VMs: ${vmNames.join(", ")}`);

    // Get detailed info for each VM
    const vmPromises = vmNames.map(async (name) => {
      try {
        const info = await getVMInfoFromDomInfo(name);
        const disk = await getVMDiskSize(name);
        // domifaddr only works when the domain is running; skip for stopped VMs
        const ipAddress =
          info.state === VMState.running
            ? await getVMIPAddress(name)
            : undefined;

        // Generate a deterministic ID from name (or use UUID if available)
        const id = name; // In production, you might want to get UUID from virsh

        return {
          id,
          name,
          state: info.state || VMState.unknown,
          cpu: info.cpu || 0,
          ram: info.ram || 0,
          disk,
          ipAddress,
        } as VMInfo;
      } catch (error) {
        logger.error(`Failed to get info for VM ${name}`, error);
        // Return minimal info if detailed fetch fails
        return {
          id: name,
          name,
          state: VMState.unknown,
          cpu: 0,
          ram: 0,
          disk: 0,
        } as VMInfo;
      }
    });

    const vms = await Promise.all(vmPromises);
    logger.info(`Successfully listed ${vms.length} VMs`);

    return vms;
  } catch (error) {
    logger.error("Failed to list VMs", error);
    throw new Error(
      `Failed to list VMs: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
};

/**
 * Get VM by name or ID
 */
export const getVM = async (vmId: string): Promise<VMInfo> => {
  try {
    logger.info(`Getting VM info for: ${vmId}`);

    const info = await getVMInfoFromDomInfo(vmId);
    const disk = await getVMDiskSize(vmId);
    // domifaddr only works when the domain is running
    const ipAddress =
      info.state === VMState.running ? await getVMIPAddress(vmId) : undefined;

    const vm: VMInfo = {
      id: vmId,
      name: vmId,
      state: info.state || VMState.unknown,
      cpu: info.cpu || 0,
      ram: info.ram || 0,
      disk,
      ipAddress,
    };

    logger.info(`Successfully retrieved VM info for: ${vmId}`);
    return vm;
  } catch (error) {
    logger.error(`Failed to get VM ${vmId}`, error);
    throw new Error(
      `Failed to get VM: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
};

/**
 * Get VM state, optionally for a specific connection (URI).
 */
export const getVMState = async (vmId: string): Promise<VMState> => {
  try {
    const output = await executeVirsh(`dominfo ${vmId}`);
    const lines = output.split("\n");

    for (const line of lines) {
      if (line.startsWith("State:")) {
        const stateString = line.split(":")[1]?.trim() || "";
        return parseVMState(stateString);
      }
    }

    return VMState.unknown;
  } catch (error) {
    logger.error(`Failed to get VM state for ${vmId}`, error);
    throw new Error(
      `Failed to get VM state: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
};

/**
 * Start VM
 */
export const startVM = async (vmId: string): Promise<void> => {
  try {
    logger.info(`Starting VM: ${vmId}`);
    await executeVirsh(`start ${vmId}`);
    logger.info(`Successfully started VM: ${vmId}`);
  } catch (error) {
    logger.error(`Failed to start VM ${vmId}`, error);
    throw new Error(
      `Failed to start VM: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
};

/**
 * Stop VM (graceful shutdown)
 */
export const stopVM = async (vmId: string): Promise<void> => {
  try {
    logger.info(`Stopping VM: ${vmId}`);
    await executeVirsh(`destroy ${vmId}`);
    logger.info(`Successfully stopped VM: ${vmId}`);
  } catch (error) {
    logger.error(`Failed to stop VM ${vmId}`, error);
    throw new Error(
      `Failed to stop VM: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
};

/**
 * Reboot VM
 */
export const rebootVM = async (vmId: string): Promise<void> => {
  try {
    logger.info(`Rebooting VM: ${vmId}`);
    await executeVirsh(`reboot ${vmId}`);
    logger.info(`Successfully rebooted VM: ${vmId}`);
  } catch (error) {
    logger.error(`Failed to reboot VM ${vmId}`, error);
    throw new Error(
      `Failed to reboot VM: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
};

/**
 * Suspend VM
 */
export const suspendVM = async (vmId: string): Promise<void> => {
  try {
    logger.info(`Suspending VM: ${vmId}`);
    await executeVirsh(`suspend ${vmId}`);
    logger.info(`Successfully suspended VM: ${vmId}`);
  } catch (error) {
    logger.error(`Failed to suspend VM ${vmId}`, error);
    throw new Error(
      `Failed to suspend VM: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
};

/**
 * Resume VM
 */
export const resumeVM = async (vmId: string): Promise<void> => {
  try {
    logger.info(`Resuming VM: ${vmId}`);
    await executeVirsh(`resume ${vmId}`);
    logger.info(`Successfully resumed VM: ${vmId}`);
  } catch (error) {
    logger.error(`Failed to resume VM ${vmId}`, error);
    throw new Error(
      `Failed to resume VM: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
};
