"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.emitVMListUpdate = exports.emitVMStateChange = exports.emitHostMetrics = exports.emitAlert = exports.getIO = exports.initializeSocketIO = void 0;
const socket_io_1 = require("socket.io");
const logger_1 = require("../utils/logger");
const jwt_1 = require("../utils/jwt");
let io = null;
/**
 * Initialize Socket.IO server
 */
const initializeSocketIO = (httpServer) => {
    io = new socket_io_1.Server(httpServer, {
        cors: {
            origin: "*", // Configure based on your needs
            methods: ["GET", "POST"],
            credentials: true,
        },
        path: "/socket.io",
    });
    // Authentication middleware for Socket.IO
    io.use((socket, next) => {
        const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace("Bearer ", "");
        if (!token) {
            return next(new Error("Authentication error: No token provided"));
        }
        try {
            const payload = (0, jwt_1.verifyAccessToken)(token);
            socket.data.user = payload;
            next();
        }
        catch (error) {
            logger_1.logger.error("Socket.IO authentication failed", error);
            next(new Error("Authentication error: Invalid token"));
        }
    });
    io.on("connection", (socket) => {
        const user = socket.data.user;
        logger_1.logger.info(`Socket.IO client connected: ${user.username} (${socket.id})`);
        socket.on("disconnect", () => {
            logger_1.logger.info(`Socket.IO client disconnected: ${user.username} (${socket.id})`);
        });
        // Join user to their personal room for targeted notifications
        socket.join(`user:${user.userId}`);
    });
    logger_1.logger.info("Socket.IO server initialized");
    return io;
};
exports.initializeSocketIO = initializeSocketIO;
/**
 * Get Socket.IO server instance
 */
const getIO = () => {
    if (!io) {
        throw new Error("Socket.IO server not initialized");
    }
    return io;
};
exports.getIO = getIO;
/**
 * Emit alert to all connected clients
 */
const emitAlert = (alert) => {
    if (!io) {
        logger_1.logger.warn("Socket.IO server not initialized, cannot emit alert");
        return;
    }
    io.emit("alert", alert);
    logger_1.logger.debug(`Alert emitted via WebSocket: ${alert.type} - ${alert.currentValue}%`);
};
exports.emitAlert = emitAlert;
/**
 * Emit host metrics update to all connected clients
 */
const emitHostMetrics = (metrics) => {
    if (!io) {
        logger_1.logger.warn("Socket.IO server not initialized, cannot emit host metrics");
        return;
    }
    io.emit("host:metrics", metrics);
    logger_1.logger.debug("Host metrics emitted via WebSocket");
};
exports.emitHostMetrics = emitHostMetrics;
/**
 * Emit VM state change to all connected clients
 */
const emitVMStateChange = (vm) => {
    if (!io) {
        logger_1.logger.warn("Socket.IO server not initialized, cannot emit VM state change");
        return;
    }
    io.emit("vm:state-change", vm);
    logger_1.logger.debug(`VM state change emitted via WebSocket: ${vm.name} - ${vm.state}`);
};
exports.emitVMStateChange = emitVMStateChange;
/**
 * Emit VM list update to all connected clients
 */
const emitVMListUpdate = (vms) => {
    if (!io) {
        logger_1.logger.warn("Socket.IO server not initialized, cannot emit VM list update");
        return;
    }
    io.emit("vm:list-update", vms);
    logger_1.logger.debug(`VM list update emitted via WebSocket: ${vms.length} VMs`);
};
exports.emitVMListUpdate = emitVMListUpdate;
//# sourceMappingURL=index.js.map