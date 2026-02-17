import { getHostMetrics } from "./hostService";
import { listVMs } from "./libvirtService";
import { emitHostMetrics, emitVMListUpdate } from "../sockets";
import { config } from "../config/env";
import { logger } from "../utils/logger";

let hostMetricsInterval: NodeJS.Timeout | null = null;
let vmListInterval: NodeJS.Timeout | null = null;
let vmListErrorCount = 0;

/**
 * Broadcast host metrics to all connected clients
 */
const broadcastHostMetrics = async (): Promise<void> => {
  try {
    const metrics = await getHostMetrics();
    emitHostMetrics(metrics);
  } catch (error) {
    logger.error("Failed to broadcast host metrics", error);
  }
};

/**
 * Broadcast VM list to all connected clients
 */
const broadcastVMList = async (): Promise<void> => {
  try {
    const vms = await listVMs();
    emitVMListUpdate(vms);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    
    // Handle virsh not available gracefully
    if (
      errorMessage.includes("virsh") && 
      (errorMessage.includes("not available") || 
       errorMessage.includes("not recognized") ||
       errorMessage.includes("not found") ||
       errorMessage.includes("command not found"))
    ) {
      // virsh not available (likely Windows or libvirt not installed)
      // Emit empty array instead of failing
      emitVMListUpdate([]);
      return;
    }
    
    // For other errors, log but don't spam (only first 3 errors)
    if (vmListErrorCount < 3) {
      logger.error("Failed to broadcast VM list", error);
      vmListErrorCount++;
    }
  }
};

/**
 * Start real-time updates broadcasting
 */
export const startRealtimeUpdates = (): void => {
  if (hostMetricsInterval || vmListInterval) {
    logger.warn("Real-time updates already started");
    return;
  }

  logger.info("Starting real-time updates broadcasting");

  // Broadcast host metrics periodically
  hostMetricsInterval = setInterval(() => {
    broadcastHostMetrics();
  }, config.realtime.hostMetricsInterval);

  // Broadcast VM list periodically
  vmListInterval = setInterval(() => {
    broadcastVMList();
  }, config.realtime.vmListUpdateInterval);

  // Initial broadcasts
  broadcastHostMetrics();
  broadcastVMList();

  logger.info(
    `Real-time updates started - Host metrics: ${config.realtime.hostMetricsInterval}ms, VM list: ${config.realtime.vmListUpdateInterval}ms`
  );
};

/**
 * Stop real-time updates broadcasting
 */
export const stopRealtimeUpdates = (): void => {
  if (hostMetricsInterval) {
    clearInterval(hostMetricsInterval);
    hostMetricsInterval = null;
  }

  if (vmListInterval) {
    clearInterval(vmListInterval);
    vmListInterval = null;
  }

  logger.info("Real-time updates stopped");
};

