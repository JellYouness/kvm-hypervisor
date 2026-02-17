import { Request, Response, NextFunction } from "express";
/**
 * GET /api/alerts
 * Get all alerts (optionally filter by resolved status)
 */
export declare const getAlertsController: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * GET /api/alerts/unresolved
 * Get only unresolved alerts
 */
export declare const getUnresolvedAlertsController: (_req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * POST /api/alerts/:id/resolve
 * Resolve an alert
 */
export declare const resolveAlertController: (req: Request, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=alertsController.d.ts.map