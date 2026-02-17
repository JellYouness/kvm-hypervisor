import si from "systeminformation";
import { logger } from "../utils/logger";

export interface HostMetrics {
  cpu: {
    usage: number; // percentage
    cores: number;
    model: string;
    speed: number; // MHz
  };
  memory: {
    total: number; // bytes
    used: number; // bytes
    free: number; // bytes
    usage: number; // percentage
  };
  disk: {
    total: number; // bytes
    used: number; // bytes
    free: number; // bytes
    usage: number; // percentage
  };
  network: {
    interfaces: Array<{
      name: string;
      bytesReceived: number;
      bytesSent: number;
      speed: number; // Mbps
    }>;
  };
  loadAverage: {
    oneMinute: number;
    fiveMinutes: number;
    fifteenMinutes: number;
  };
  uptime: number; // seconds
  timestamp: string;
}

/**
 * Get CPU usage percentage
 * Note: systeminformation doesn't provide instant CPU usage,
 * so we calculate it over a short interval
 */
const getCPUUsage = async (): Promise<number> => {
  try {
    // Get CPU usage over 1 second interval
    const cpuData = await si.currentLoad();
    return cpuData.currentLoad || 0;
  } catch (error) {
    logger.error("Failed to get CPU usage", error);
    throw new Error("Failed to get CPU usage");
  }
};

/**
 * Get CPU information
 */
const getCPUInfo = async () => {
  try {
    const cpuData = await si.cpu();
    return {
      cores: cpuData.cores || 0,
      model: cpuData.brand || "Unknown",
      speed: cpuData.speed || 0,
    };
  } catch (error) {
    logger.error("Failed to get CPU info", error);
    throw new Error("Failed to get CPU info");
  }
};

/**
 * Get memory usage
 */
const getMemoryInfo = async () => {
  try {
    const memData = await si.mem();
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
  } catch (error) {
    logger.error("Failed to get memory info", error);
    throw new Error("Failed to get memory info");
  }
};

/**
 * Get disk usage (root filesystem)
 */
const getDiskInfo = async () => {
  try {
    const fsSize = await si.fsSize();
    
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
  } catch (error) {
    logger.error("Failed to get disk info", error);
    throw new Error("Failed to get disk info");
  }
};

/**
 * Get network statistics
 */
const getNetworkInfo = async () => {
  try {
    const networkStats = await si.networkStats();
    const networkInterfaces = await si.networkInterfaces();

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
  } catch (error) {
    logger.error("Failed to get network info", error);
    throw new Error("Failed to get network info");
  }
};

/**
 * Get load average
 */
const getLoadAverage = async () => {
  try {
    // Use native os.loadavg() for accurate load average (1, 5, 15 min)
    const os = await import("os");
    const loadAvg = os.loadavg();
    return {
      oneMinute: loadAvg[0] || 0,
      fiveMinutes: loadAvg[1] || 0,
      fifteenMinutes: loadAvg[2] || 0,
    };
  } catch (error) {
    logger.error("Failed to get load average", error);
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
const getUptime = async (): Promise<number> => {
  try {
    const uptime = await si.time();
    return uptime.uptime || 0;
  } catch (error) {
    // Fallback to os.uptime()
    try {
      const os = await import("os");
      return os.uptime();
    } catch (fallbackError) {
      logger.error("Failed to get uptime", error);
      return 0;
    }
  }
};

/**
 * Get comprehensive host metrics
 */
export const getHostMetrics = async (): Promise<HostMetrics> => {
  try {
    logger.debug("Collecting host metrics");

    // Collect all metrics in parallel for better performance
    const [cpuUsage, cpuInfo, memoryInfo, diskInfo, networkInfo, loadAvg, uptime] =
      await Promise.all([
        getCPUUsage(),
        getCPUInfo(),
        getMemoryInfo(),
        getDiskInfo(),
        getNetworkInfo(),
        getLoadAverage(),
        getUptime(),
      ]);

    const metrics: HostMetrics = {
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

    logger.debug("Successfully collected host metrics");
    return metrics;
  } catch (error) {
    logger.error("Failed to collect host metrics", error);
    throw new Error(
      `Failed to collect host metrics: ${error instanceof Error ? error.message : "Unknown error"}`
    );
  }
};

