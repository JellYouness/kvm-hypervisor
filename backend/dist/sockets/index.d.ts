import { Server as SocketIOServer } from "socket.io";
import { Server as HTTPServer } from "http";
/**
 * Initialize Socket.IO server
 */
export declare const initializeSocketIO: (httpServer: HTTPServer) => SocketIOServer;
/**
 * Get Socket.IO server instance
 */
export declare const getIO: () => SocketIOServer;
/**
 * Emit alert to all connected clients
 */
export declare const emitAlert: (alert: {
    id: string;
    type: string;
    threshold: number;
    currentValue: number;
    triggeredAt: Date;
    message?: string;
}) => void;
/**
 * Emit host metrics update to all connected clients
 */
export declare const emitHostMetrics: (metrics: {
    cpu: {
        usage: number;
        cores: number;
        model: string;
        speed: number;
    };
    memory: {
        total: number;
        used: number;
        free: number;
        usage: number;
    };
    disk: {
        total: number;
        used: number;
        free: number;
        usage: number;
    };
    network: {
        interfaces: Array<{
            name: string;
            bytesReceived: number;
            bytesSent: number;
            speed: number;
        }>;
    };
    loadAverage: {
        oneMinute: number;
        fiveMinutes: number;
        fifteenMinutes: number;
    };
    uptime: number;
    timestamp: string;
}) => void;
/**
 * Emit VM state change to all connected clients
 */
export declare const emitVMStateChange: (vm: {
    id: string;
    name: string;
    state: string;
    cpu: number;
    ram: number;
    disk: number;
    ipAddress?: string;
    timestamp: string;
}) => void;
/**
 * Emit VM list update to all connected clients
 */
export declare const emitVMListUpdate: (vms: Array<{
    id: string;
    name: string;
    state: string;
    cpu: number;
    ram: number;
    disk: number;
    ipAddress?: string;
}>) => void;
//# sourceMappingURL=index.d.ts.map