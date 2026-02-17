"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getHostMetrics = void 0;
const systeminformation_1 = __importDefault(require("systeminformation"));
const logger_1 = require("../utils/logger");
/**
 * Get CPU usage percentage
 * Note: systeminformation doesn't provide instant CPU usage,
 * so we calculate it over a short interval
 */
const getCPUUsage = async () => {
    try {
        // Get CPU usage over 1 second interval
        const cpuData = await systeminformation_1.default.currentLoad();
        return cpuData.currentLoad || 0;
    }
    catch (error) {
        logger_1.logger.error("Failed to get CPU usage", error);
        throw new Error("Failed to get CPU usage");
    }
};
/**
 * Get CPU information
 */
const getCPUInfo = async () => {
    try {
        const cpuData = await systeminformation_1.default.cpu();
        return {
            cores: cpuData.cores || 0,
            model: cpuData.brand || "Unknown",
            speed: cpuData.speed || 0,
        };
    }
    catch (error) {
        logger_1.logger.error("Failed to get CPU info", error);
        throw new Error("Failed to get CPU info");
    }
};
/**
 * Get memory usage
 */
const getMemoryInfo = async () => {
    try {
        const memData = await systeminformation_1.default.mem();
        const total = memData.total || 0;
        const used = memData.used || 0;
        const free = memData.free || 0;
        const usage = total > 0 ? (used / total) * 100 : 0;
        return {
            total,
            used,
            free,
            usage: Math.round(usage * 100) / 100, // Round to 2 decimal places
        };
    }
    catch (error) {
        logger_1.logger.error("Failed to get memory info", error);
        throw new Error("Failed to get memory info");
    }
};
/**
 * Get disk usage (root filesystem)
 */
const getDiskInfo = async () => {
    try {
        const fsSize = await systeminformation_1.default.fsSize();
        // Get root filesystem (usually the first one or the one mounted at /)
        const rootFs = fsSize.find((fs) => fs.mount === "/") || fsSize[0];
        if (!rootFs) {
            throw new Error("No filesystem found");
        }
        const total = rootFs.size || 0;
        const used = rootFs.used || 0;
        const free = rootFs.available || 0;
        const usage = total > 0 ? (used / total) * 100 : 0;
        return {
            total,
            used,
            free,
            usage: Math.round(usage * 100) / 100, // Round to 2 decimal places
        };
    }
    catch (error) {
        logger_1.logger.error("Failed to get disk info", error);
        throw new Error("Failed to get disk info");
    }
};
/**
 * Get network statistics
 */
const getNetworkInfo = async () => {
    try {
        const networkStats = await systeminformation_1.default.networkStats();
        const networkInterfaces = await systeminformation_1.default.networkInterfaces();
        const interfaces = networkStats.map((stat) => {
            const iface = networkInterfaces.find((ni) => ni.iface === stat.iface);
            return {
                name: stat.iface,
                bytesReceived: stat.rx_bytes || 0,
                bytesSent: stat.tx_bytes || 0,
                speed: iface?.speed || 0,
            };
        });
        return { interfaces };
    }
    catch (error) {
        logger_1.logger.error("Failed to get network info", error);
        throw new Error("Failed to get network info");
    }
};
/**
 * Get load average
 */
const getLoadAverage = async () => {
    try {
        // Use native os.loadavg() for accurate load average (1, 5, 15 min)
        const os = await Promise.resolve().then(() => __importStar(require("os")));
        const loadAvg = os.loadavg();
        return {
            oneMinute: loadAvg[0] || 0,
            fiveMinutes: loadAvg[1] || 0,
            fifteenMinutes: loadAvg[2] || 0,
        };
    }
    catch (error) {
        logger_1.logger.error("Failed to get load average", error);
        // Return zeros if we can't get load average
        return {
            oneMinute: 0,
            fiveMinutes: 0,
            fifteenMinutes: 0,
        };
    }
};
/**
 * Get system uptime
 */
const getUptime = async () => {
    try {
        const uptime = await systeminformation_1.default.time();
        return uptime.uptime || 0;
    }
    catch (error) {
        // Fallback to os.uptime()
        try {
            const os = await Promise.resolve().then(() => __importStar(require("os")));
            return os.uptime();
        }
        catch (fallbackError) {
            logger_1.logger.error("Failed to get uptime", error);
            return 0;
        }
    }
};
/**
 * Get comprehensive host metrics
 */
const getHostMetrics = async () => {
    try {
        logger_1.logger.debug("Collecting host metrics");
        // Collect all metrics in parallel for better performance
        const [cpuUsage, cpuInfo, memoryInfo, diskInfo, networkInfo, loadAvg, uptime] = await Promise.all([
            getCPUUsage(),
            getCPUInfo(),
            getMemoryInfo(),
            getDiskInfo(),
            getNetworkInfo(),
            getLoadAverage(),
            getUptime(),
        ]);
        const metrics = {
            cpu: {
                usage: Math.round(cpuUsage * 100) / 100, // Round to 2 decimal places
                ...cpuInfo,
            },
            memory: memoryInfo,
            disk: diskInfo,
            network: networkInfo,
            loadAverage: loadAvg,
            uptime,
            timestamp: new Date().toISOString(),
        };
        logger_1.logger.debug("Successfully collected host metrics");
        return metrics;
    }
    catch (error) {
        logger_1.logger.error("Failed to collect host metrics", error);
        throw new Error(`Failed to collect host metrics: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
};
exports.getHostMetrics = getHostMetrics;
//# sourceMappingURL=hostService.js.map