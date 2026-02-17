import { Server as SocketIOServer } from "socket.io";
import { Server as HTTPServer } from "http";
import { logger } from "../utils/logger";
import { verifyAccessToken, TokenPayload } from "../utils/jwt";

let io: SocketIOServer | null = null;

/**
 * Initialize Socket.IO server
 */
export const initializeSocketIO = (httpServer: HTTPServer): SocketIOServer => {
  io = new SocketIOServer(httpServer, {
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
      const payload = verifyAccessToken(token);
      socket.data.user = payload;
      next();
    } catch (error) {
      logger.error("Socket.IO authentication failed", error);
      next(new Error("Authentication error: Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    const user = socket.data.user as TokenPayload;
    logger.info(`Socket.IO client connected: ${user.username} (${socket.id})`);

    socket.on("disconnect", () => {
      logger.info(`Socket.IO client disconnected: ${user.username} (${socket.id})`);
    });

    // Join user to their personal room for targeted notifications
    socket.join(`user:${user.userId}`);
  });

  logger.info("Socket.IO server initialized");
  return io;
};

/**
 * Get Socket.IO server instance
 */
export const getIO = (): SocketIOServer => {
  if (!io) {
    throw new Error("Socket.IO server not initialized");
  }
  return io;
};

/**
 * Emit alert to all connected clients
 */
export const emitAlert = (alert: {
  id: string;
  type: string;
  threshold: number;
  currentValue: number;
  triggeredAt: Date;
  message?: string;
}): void => {
  if (!io) {
    logger.warn("Socket.IO server not initialized, cannot emit alert");
    return;
  }

  io.emit("alert", alert);
  logger.debug(`Alert emitted via WebSocket: ${alert.type} - ${alert.currentValue}%`);
};

/**
 * Emit host metrics update to all connected clients
 */
export const emitHostMetrics = (metrics: {
  cpu: { usage: number; cores: number; model: string; speed: number };
  memory: { total: number; used: number; free: number; usage: number };
  disk: { total: number; used: number; free: number; usage: number };
  network: { interfaces: Array<{ name: string; bytesReceived: number; bytesSent: number; speed: number }> };
  loadAverage: { oneMinute: number; fiveMinutes: number; fifteenMinutes: number };
  uptime: number;
  timestamp: string;
}): void => {
  if (!io) {
    logger.warn("Socket.IO server not initialized, cannot emit host metrics");
    return;
  }

  io.emit("host:metrics", metrics);
  logger.debug("Host metrics emitted via WebSocket");
};

/**
 * Emit VM state change to all connected clients
 */
export const emitVMStateChange = (vm: {
  id: string;
  name: string;
  state: string;
  cpu: number;
  ram: number;
  disk: number;
  ipAddress?: string;
  timestamp: string;
}): void => {
  if (!io) {
    logger.warn("Socket.IO server not initialized, cannot emit VM state change");
    return;
  }

  io.emit("vm:state-change", vm);
  logger.debug(`VM state change emitted via WebSocket: ${vm.name} - ${vm.state}`);
};

/**
 * Emit VM list update to all connected clients
 */
export const emitVMListUpdate = (vms: Array<{
  id: string;
  name: string;
  state: string;
  cpu: number;
  ram: number;
  disk: number;
  ipAddress?: string;
}>): void => {
  if (!io) {
    logger.warn("Socket.IO server not initialized, cannot emit VM list update");
    return;
  }

  io.emit("vm:list-update", vms);
  logger.debug(`VM list update emitted via WebSocket: ${vms.length} VMs`);
};

