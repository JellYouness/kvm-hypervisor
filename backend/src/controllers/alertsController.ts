import { Request, Response, NextFunction } from "express";
import {
  getAllAlerts,
  getUnresolvedAlerts,
  resolveAlert,
} from "../services/alertsService";
import { AppError } from "../middlewares/errorHandler";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * GET /api/alerts
 * Get all alerts (optionally filter by resolved status)
 */
export const getAlertsController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const includeResolved = req.query.resolved !== "false";
    const alerts = await getAllAlerts(includeResolved);

    res.status(200).json({
      success: true,
      data: alerts,
      count: alerts.length,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/alerts/unresolved
 * Get only unresolved alerts
 */
export const getUnresolvedAlertsController = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const alerts = await getUnresolvedAlerts();

    res.status(200).json({
      success: true,
      data: alerts,
      count: alerts.length,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/alerts/:id/resolve
 * Resolve an alert
 */
export const resolveAlertController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const alertId = Array.isArray(id) ? id[0] : id;

    if (!alertId) {
      const error: AppError = new Error("Alert ID is required");
      error.statusCode = 400;
      throw error;
    }

    // Check if alert exists
    const alert = await prisma.alert.findUnique({
      where: { id: alertId },
    });

    if (!alert) {
      const error: AppError = new Error("Alert not found");
      error.statusCode = 404;
      throw error;
    }

    await resolveAlert(alertId);

    res.status(200).json({
      success: true,
      message: `Alert ${alertId} resolved successfully`,
    });
  } catch (error) {
    next(error);
  }
};

