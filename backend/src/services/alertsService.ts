import { PrismaClient, AlertType } from "@prisma/client";
import { getHostMetrics, HostMetrics } from "./hostService";
import { config } from "../config/env";
import { logger } from "../utils/logger";
import { emitAlert } from "../sockets";

const prisma = new PrismaClient();

export interface AlertThresholds {
  cpu: number;
  ram: number;
  disk: number;
  network?: number;
}

/**
 * Check if an alert should be triggered for a given metric
 */
const shouldTriggerAlert = (
  _type: AlertType,
  currentValue: number,
  threshold: number
): boolean => {
  return currentValue >= threshold;
};

/**
 * Create or update alert in database
 */
const createOrUpdateAlert = async (
  type: AlertType,
  threshold: number,
  currentValue: number
): Promise<void> => {
  try {
    // Check if there's an unresolved alert of this type
    const existingAlert = await prisma.alert.findFirst({
      where: {
        type,
        isResolved: false,
      },
      orderBy: {
        triggeredAt: "desc",
      },
    });

    if (existingAlert) {
      // Update existing alert if threshold is still exceeded
      if (shouldTriggerAlert(type, currentValue, threshold)) {
        await prisma.alert.update({
          where: { id: existingAlert.id },
          data: {
            currentValue,
            threshold,
          },
        });
        logger.debug(`Updated existing alert: ${type} - ${currentValue}%`);
      } else {
        // Resolve alert if threshold is no longer exceeded
        await prisma.alert.update({
          where: { id: existingAlert.id },
          data: {
            isResolved: true,
            resolvedAt: new Date(),
          },
        });
        logger.info(`Alert resolved: ${type}`);
      }
    } else {
      // Create new alert if threshold is exceeded
      if (shouldTriggerAlert(type, currentValue, threshold)) {
        const alert = await prisma.alert.create({
          data: {
            type,
            threshold,
            currentValue,
            isResolved: false,
          },
        });

        // Emit alert via WebSocket
        emitAlert({
          id: alert.id,
          type,
          threshold,
          currentValue,
          triggeredAt: alert.triggeredAt,
          message: `${type.toUpperCase()} usage is ${currentValue.toFixed(2)}%, exceeding threshold of ${threshold}%`,
        });

        logger.warn(`Alert triggered: ${type} - ${currentValue.toFixed(2)}% (threshold: ${threshold}%)`);
      }
    }
  } catch (error) {
    logger.error(`Failed to create/update alert for ${type}`, error);
  }
};

/**
 * Evaluate CPU usage and create alerts if needed
 */
const evaluateCPUAlert = async (metrics: HostMetrics): Promise<void> => {
  const threshold = config.alerts.thresholds.cpu;
  const currentValue = metrics.cpu.usage;

  await createOrUpdateAlert(AlertType.cpu, threshold, currentValue);
};

/**
 * Evaluate RAM usage and create alerts if needed
 */
const evaluateRAMAlert = async (metrics: HostMetrics): Promise<void> => {
  const threshold = config.alerts.thresholds.ram;
  const currentValue = metrics.memory.usage;

  await createOrUpdateAlert(AlertType.ram, threshold, currentValue);
};

/**
 * Evaluate Disk usage and create alerts if needed
 */
const evaluateDiskAlert = async (metrics: HostMetrics): Promise<void> => {
  const threshold = config.alerts.thresholds.disk;
  const currentValue = metrics.disk.usage;

  await createOrUpdateAlert(AlertType.disk, threshold, currentValue);
};

/**
 * Evaluate Network usage and create alerts if needed
 */
const evaluateNetworkAlert = async (_metrics: HostMetrics): Promise<void> => {
  // Network alerts are optional - check if threshold is configured
  if (!config.alerts.thresholds.network) {
    return;
  }

  // Network alerts require more complex logic:
  // - Comparing against interface speed
  // - Tracking rate of change over time
  // - Detecting network saturation
  // For now, we'll skip network alerts as they require additional infrastructure
  logger.debug("Network alert evaluation skipped (complex metric - not implemented)");
};

/**
 * Evaluate all alerts based on current host metrics
 */
export const evaluateAlerts = async (): Promise<void> => {
  try {
    logger.debug("Evaluating alerts...");

    const metrics = await getHostMetrics();

    // Evaluate all alert types in parallel
    await Promise.all([
      evaluateCPUAlert(metrics),
      evaluateRAMAlert(metrics),
      evaluateDiskAlert(metrics),
      evaluateNetworkAlert(metrics),
    ]);

    logger.debug("Alert evaluation completed");
  } catch (error) {
    logger.error("Failed to evaluate alerts", error);
  }
};

/**
 * Start periodic alert evaluation
 */
let evaluationInterval: NodeJS.Timeout | null = null;

export const startAlertEvaluation = (): void => {
  if (evaluationInterval) {
    logger.warn("Alert evaluation already started");
    return;
  }

  logger.info(
    `Starting alert evaluation with interval: ${config.alerts.evaluationInterval}ms`
  );

  // Run initial evaluation
  evaluateAlerts();

  // Set up periodic evaluation
  evaluationInterval = setInterval(() => {
    evaluateAlerts();
  }, config.alerts.evaluationInterval);
};

/**
 * Stop periodic alert evaluation
 */
export const stopAlertEvaluation = (): void => {
  if (evaluationInterval) {
    clearInterval(evaluationInterval);
    evaluationInterval = null;
    logger.info("Alert evaluation stopped");
  }
};

/**
 * Get all alerts (resolved and unresolved)
 */
export const getAllAlerts = async (includeResolved: boolean = true) => {
  return await prisma.alert.findMany({
    where: includeResolved ? {} : { isResolved: false },
    orderBy: {
      triggeredAt: "desc",
    },
  });
};

/**
 * Get unresolved alerts
 */
export const getUnresolvedAlerts = async () => {
  return await prisma.alert.findMany({
    where: {
      isResolved: false,
    },
    orderBy: {
      triggeredAt: "desc",
    },
  });
};

/**
 * Resolve an alert
 */
export const resolveAlert = async (alertId: string): Promise<void> => {
  await prisma.alert.update({
    where: { id: alertId },
    data: {
      isResolved: true,
      resolvedAt: new Date(),
    },
  });
  logger.info(`Alert resolved: ${alertId}`);
};

