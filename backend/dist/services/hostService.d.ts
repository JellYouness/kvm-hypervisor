export interface HostMetrics {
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
}
/**
 * Get comprehensive host metrics
 */
export declare const getHostMetrics: () => Promise<HostMetrics>;
//# sourceMappingURL=hostService.d.ts.map