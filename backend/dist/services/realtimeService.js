"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stopRealtimeUpdates = exports.startRealtimeUpdates = void 0;
const hostService_1 = require("./hostService");
const libvirtService_1 = require("./libvirtService");
const sockets_1 = require("../sockets");
const env_1 = require("../config/env");
const logger_1 = require("../utils/logger");
let hostMetricsInterval = null;
let vmListInterval = null;
/**
 * Broadcast host metrics to all connected clients
 */
const broadcastHostMetrics = async () => {
    try {
        const metrics = await (0, hostService_1.getHostMetrics)();
        (0, sockets_1.emitHostMetrics)(metrics);
    }
    catch (error) {
        logger_1.logger.error("Failed to broadcast host metrics", error);
    }
};
/**
 * Broadcast VM list to all connected clients
 */
const broadcastVMList = async () => {
    try {
        const vms = await (0, libvirtService_1.listVMs)();
        (0, sockets_1.emitVMListUpdate)(vms);
    }
    catch (error) {
        logger_1.logger.error("Failed to broadcast VM list", error);
    }
};
/**
 * Start real-time updates broadcasting
 */
const startRealtimeUpdates = () => {
    if (hostMetricsInterval || vmListInterval) {
        logger_1.logger.warn("Real-time updates already started");
        return;
    }
    logger_1.logger.info("Starting real-time updates broadcasting");
    // Broadcast host metrics periodically
    hostMetricsInterval = setInterval(() => {
        broadcastHostMetrics();
    }, env_1.config.realtime.hostMetricsInterval);
    // Broadcast VM list periodically
    vmListInterval = setInterval(() => {
        broadcastVMList();
    }, env_1.config.realtime.vmListUpdateInterval);
    // Initial broadcasts
    broadcastHostMetrics();
    broadcastVMList();
    logger_1.logger.info(`Real-time updates started - Host metrics: ${env_1.config.realtime.hostMetricsInterval}ms, VM list: ${env_1.config.realtime.vmListUpdateInterval}ms`);
};
exports.startRealtimeUpdates = startRealtimeUpdates;
/**
 * Stop real-time updates broadcasting
 */
const stopRealtimeUpdates = () => {
    if (hostMetricsInterval) {
        clearInterval(hostMetricsInterval);
        hostMetricsInterval = null;
    }
    if (vmListInterval) {
        clearInterval(vmListInterval);
        vmListInterval = null;
    }
    logger_1.logger.info("Real-time updates stopped");
};
exports.stopRealtimeUpdates = stopRealtimeUpdates;
//# sourceMappingURL=realtimeService.js.map