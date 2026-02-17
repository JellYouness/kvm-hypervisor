export interface AlertThresholds {
    cpu: number;
    ram: number;
    disk: number;
    network?: number;
}
/**
 * Evaluate all alerts based on current host metrics
 */
export declare const evaluateAlerts: () => Promise<void>;
export declare const startAlertEvaluation: () => void;
/**
 * Stop periodic alert evaluation
 */
export declare const stopAlertEvaluation: () => void;
/**
 * Get all alerts (resolved and unresolved)
 */
export declare const getAllAlerts: (includeResolved?: boolean) => Promise<{
    id: string;
    type: import(".prisma/client").$Enums.AlertType;
    threshold: number;
    currentValue: number;
    triggeredAt: Date;
    resolvedAt: Date | null;
    isResolved: boolean;
}[]>;
/**
 * Get unresolved alerts
 */
export declare const getUnresolvedAlerts: () => Promise<{
    id: string;
    type: import(".prisma/client").$Enums.AlertType;
    threshold: number;
    currentValue: number;
    triggeredAt: Date;
    resolvedAt: Date | null;
    isResolved: boolean;
}[]>;
/**
 * Resolve an alert
 */
export declare const resolveAlert: (alertId: string) => Promise<void>;
//# sourceMappingURL=alertsService.d.ts.map