import { VMState } from "@prisma/client";
export interface VMInfo {
    id: string;
    name: string;
    state: VMState;
    cpu: number;
    ram: number;
    disk: number;
    ipAddress?: string;
}
export interface LibvirtError extends Error {
    code?: number;
    stderr?: string;
}
/**
 * List all VMs
 */
export declare const listVMs: () => Promise<VMInfo[]>;
/**
 * Get VM by name or ID
 */
export declare const getVM: (vmId: string) => Promise<VMInfo>;
/**
 * Get VM state
 */
export declare const getVMState: (vmId: string) => Promise<VMState>;
/**
 * Start VM
 */
export declare const startVM: (vmId: string) => Promise<void>;
/**
 * Stop VM (graceful shutdown)
 */
export declare const stopVM: (vmId: string) => Promise<void>;
/**
 * Reboot VM
 */
export declare const rebootVM: (vmId: string) => Promise<void>;
/**
 * Suspend VM
 */
export declare const suspendVM: (vmId: string) => Promise<void>;
/**
 * Resume VM
 */
export declare const resumeVM: (vmId: string) => Promise<void>;
//# sourceMappingURL=libvirtService.d.ts.map