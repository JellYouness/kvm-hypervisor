"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveAlertController = exports.getUnresolvedAlertsController = exports.getAlertsController = void 0;
const alertsService_1 = require("../services/alertsService");
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
/**
 * GET /api/alerts
 * Get all alerts (optionally filter by resolved status)
 */
const getAlertsController = async (req, res, next) => {
    try {
        const includeResolved = req.query.resolved !== "false";
        const alerts = await (0, alertsService_1.getAllAlerts)(includeResolved);
        res.status(200).json({
            success: true,
            data: alerts,
            count: alerts.length,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.getAlertsController = getAlertsController;
/**
 * GET /api/alerts/unresolved
 * Get only unresolved alerts
 */
const getUnresolvedAlertsController = async (_req, res, next) => {
    try {
        const alerts = await (0, alertsService_1.getUnresolvedAlerts)();
        res.status(200).json({
            success: true,
            data: alerts,
            count: alerts.length,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.getUnresolvedAlertsController = getUnresolvedAlertsController;
/**
 * POST /api/alerts/:id/resolve
 * Resolve an alert
 */
const resolveAlertController = async (req, res, next) => {
    try {
        const { id } = req.params;
        const alertId = Array.isArray(id) ? id[0] : id;
        if (!alertId) {
            const error = new Error("Alert ID is required");
            error.statusCode = 400;
            throw error;
        }
        // Check if alert exists
        const alert = await prisma.alert.findUnique({
            where: { id: alertId },
        });
        if (!alert) {
            const error = new Error("Alert not found");
            error.statusCode = 404;
            throw error;
        }
        await (0, alertsService_1.resolveAlert)(alertId);
        res.status(200).json({
            success: true,
            message: `Alert ${alertId} resolved successfully`,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.resolveAlertController = resolveAlertController;
//# sourceMappingURL=alertsController.js.map