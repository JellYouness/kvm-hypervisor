export declare const config: {
    port: number;
    nodeEnv: string;
    https: {
        enabled: boolean;
        keyPath: string;
        certPath: string;
    };
    cors: {
        origin: string;
        credentials: boolean;
    };
    rateLimit: {
        windowMs: number;
        max: number;
    };
    jwt: {
        accessTokenSecret: string;
        refreshTokenSecret: string;
        accessTokenExpiry: string;
        refreshTokenExpiry: string;
    };
    libvirt: {
        uri: string;
        virshPath: string;
        timeout: number;
    };
    alerts: {
        evaluationInterval: number;
        thresholds: {
            cpu: number;
            ram: number;
            disk: number;
            network: number;
        };
    };
    realtime: {
        hostMetricsInterval: number;
        vmListUpdateInterval: number;
    };
};
//# sourceMappingURL=env.d.ts.map