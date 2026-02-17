"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveAlert = exports.getUnresolvedAlerts = exports.getAllAlerts = exports.stopAlertEvaluation = exports.startAlertEvaluation = exports.evaluateAlerts = void 0;
const client_1 = require("@prisma/client");
const hostService_1 = require("./hostService");
const env_1 = require("../config/env");
const logger_1 = require("../utils/logger");
const sockets_1 = require("../sockets");
const prisma = new client_1.PrismaClient();
/**
 * Check if an alert should be triggered for a given metric
 */
const shouldTriggerAlert = (_type, currentValue, threshold) => {
    return currentValue >= threshold;
};
/**
 * Create or update alert in database
 */
const createOrUpdateAlert = async (type, threshold, currentValue) => {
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
                logger_1.logger.debug(`Updated existing alert: ${type} - ${currentValue}%`);
            }
            else {
                // Resolve alert if threshold is no longer exceeded
                await prisma.alert.update({
                    where: { id: existingAlert.id },
                    data: {
                        isResolved: true,
                        resolvedAt: new Date(),
                    },
                });
                logger_1.logger.info(`Alert resolved: ${type}`);
            }
        }
        else {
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
                (0, sockets_1.emitAlert)({
                    id: alert.id,
                    type,
                    threshold,
                    currentValue,
                    triggeredAt: alert.triggeredAt,
                    message: `${type.toUpperCase()} usage is ${currentValue.toFixed(2)}%, exceeding threshold of ${threshold}%`,
                });
                logger_1.logger.warn(`Alert triggered: ${type} - ${currentValue.toFixed(2)}% (threshold: ${threshold}%)`);
            }
        }
    }
    catch (error) {
        logger_1.logger.error(`Failed to create/update alert for ${type}`, error);
    }
};
/**
 * Evaluate CPU usage and create alerts if needed
 */
const evaluateCPUAlert = async (metrics) => {
    const threshold = env_1.config.alerts.thresholds.cpu;
    const currentValue = metrics.cpu.usage;
    await createOrUpdateAlert(client_1.AlertType.cpu, threshold, currentValue);
};
/**
 * Evaluate RAM usage and create alerts if needed
 */
const evaluateRAMAlert = async (metrics) => {
    const threshold = env_1.config.alerts.thresholds.ram;
    const currentValue = metrics.memory.usage;
    await createOrUpdateAlert(client_1.AlertType.ram, threshold, currentValue);
};
/**
 * Evaluate Disk usage and create alerts if needed
 */
const evaluateDiskAlert = async (metrics) => {
    const threshold = env_1.config.alerts.thresholds.disk;
    const currentValue = metrics.disk.usage;
    await createOrUpdateAlert(client_1.AlertType.disk, threshold, currentValue);
};
/**
 * Evaluate Network usage and create alerts if needed
 */
const evaluateNetworkAlert = async (_metrics) => {
    // Network alerts are optional - check if threshold is configured
    if (!env_1.config.alerts.thresholds.network) {
        return;
    }
    // Network alerts require more complex logic:
    // - Comparing against interface speed
    // - Tracking rate of change over time
    // - Detecting network saturation
    // For now, we'll skip network alerts as they require additional infrastructure
    logger_1.logger.debug("Network alert evaluation skipped (complex metric - not implemented)");
};
/**
 * Evaluate all alerts based on current host metrics
 */
const evaluateAlerts = async () => {
    try {
        logger_1.logger.debug("Evaluating alerts...");
        const metrics = await (0, hostService_1.getHostMetrics)();
        // Evaluate all alert types in parallel
        await Promise.all([
            evaluateCPUAlert(metrics),
            evaluateRAMAlert(metrics),
            evaluateDiskAlert(metrics),
            evaluateNetworkAlert(metrics),
        ]);
        logger_1.logger.debug("Alert evaluation completed");
    }
    catch (error) {
        logger_1.logger.error("Failed to evaluate alerts", error);
    }
};
exports.evaluateAlerts = evaluateAlerts;
/**
 * Start periodic alert evaluation
 */
let evaluationInterval = null;
const startAlertEvaluation = () => {
    if (evaluationInterval) {
        logger_1.logger.warn("Alert evaluation already started");
        return;
    }
    logger_1.logger.info(`Starting alert evaluation with interval: ${env_1.config.alerts.evaluationInterval}ms`);
    // Run initial evaluation
    (0, exports.evaluateAlerts)();
    // Set up periodic evaluation
    evaluationInterval = setInterval(() => {
        (0, exports.evaluateAlerts)();
    }, env_1.config.alerts.evaluationInterval);
};
exports.startAlertEvaluation = startAlertEvaluation;
/**
 * Stop periodic alert evaluation
 */
const stopAlertEvaluation = () => {
    if (evaluationInterval) {
        clearInterval(evaluationInterval);
        evaluationInterval = null;
        logger_1.logger.info("Alert evaluation stopped");
    }
};
exports.stopAlertEvaluation = stopAlertEvaluation;
/**
 * Get all alerts (resolved and unresolved)
 */
const getAllAlerts = async (includeResolved = true) => {
    return await prisma.alert.findMany({
        where: includeResolved ? {} : { isResolved: false },
        orderBy: {
            triggeredAt: "desc",
        },
    });
};
exports.getAllAlerts = getAllAlerts;
/**
 * Get unresolved alerts
 */
const getUnresolvedAlerts = async () => {
    return await prisma.alert.findMany({
        where: {
            isResolved: false,
        },
        orderBy: {
            triggeredAt: "desc",
        },
    });
};
exports.getUnresolvedAlerts = getUnresolvedAlerts;
/**
 * Resolve an alert
 */
const resolveAlert = async (alertId) => {
    await prisma.alert.update({
        where: { id: alertId },
        data: {
            isResolved: true,
            resolvedAt: new Date(),
        },
    });
    logger_1.logger.info(`Alert resolved: ${alertId}`);
};
exports.resolveAlert = resolveAlert;
//# sourceMappingURL=alertsService.js.map