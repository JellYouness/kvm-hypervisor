"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.config = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
exports.config = {
    port: parseInt(process.env.PORT || "3000", 10),
    nodeEnv: process.env.NODE_ENV || "development",
    https: {
        enabled: process.env.HTTPS_ENABLED === "true",
        keyPath: process.env.HTTPS_KEY_PATH || "",
        certPath: process.env.HTTPS_CERT_PATH || "",
    },
    cors: {
        origin: process.env.CORS_ORIGIN || "*",
        credentials: true,
    },
    rateLimit: {
        windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || "900000", 10), // 15 minutes
        max: parseInt(process.env.RATE_LIMIT_MAX || "100", 10), // limit each IP to 100 requests per windowMs
    },
    jwt: {
        accessTokenSecret: process.env.JWT_ACCESS_SECRET ||
            "your-access-secret-key-change-in-production",
        refreshTokenSecret: process.env.JWT_REFRESH_SECRET ||
            "your-refresh-secret-key-change-in-production",
        accessTokenExpiry: process.env.JWT_ACCESS_EXPIRY || "15m",
        refreshTokenExpiry: process.env.JWT_REFRESH_EXPIRY || "7d",
    },
    libvirt: {
        uri: process.env.LIBVIRT_URI || "qemu:///system",
        virshPath: process.env.VIRSH_PATH || "virsh",
        timeout: parseInt(process.env.LIBVIRT_TIMEOUT || "30000", 10), // 30 seconds
    },
    alerts: {
        evaluationInterval: parseInt(process.env.ALERT_EVALUATION_INTERVAL || "30000", 10), // 30 seconds
        thresholds: {
            cpu: parseFloat(process.env.ALERT_CPU_THRESHOLD || "80"), // 80%
            ram: parseFloat(process.env.ALERT_RAM_THRESHOLD || "85"), // 85%
            disk: parseFloat(process.env.ALERT_DISK_THRESHOLD || "90"), // 90%
            network: parseFloat(process.env.ALERT_NETWORK_THRESHOLD || "1000"), // 1000 Mbps (optional)
        },
    },
    realtime: {
        hostMetricsInterval: parseInt(process.env.REALTIME_HOST_METRICS_INTERVAL || "5000", 10), // 5 seconds
        vmListUpdateInterval: parseInt(process.env.REALTIME_VM_LIST_INTERVAL || "10000", 10), // 10 seconds
    },
};
//# sourceMappingURL=env.js.map