import { Request, Response, NextFunction } from "express";
import { getHostMetrics } from "../services/hostService";

/**
 * GET /host/status
 * Get host system metrics
 */
export const getHostStatusController = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const startTime = Date.now();
    
    const metrics = await getHostMetrics();
    
    const responseTime = Date.now() - startTime;
    
    // Log if response time is high (warning threshold: 1 second)
    if (responseTime > 1000) {
      console.warn(`[WARN] Host status endpoint took ${responseTime}ms to respond`);
    }

    res.status(200).json({
      success: true,
      data: metrics,
      responseTime: `${responseTime}ms`,
    });
  } catch (error) {
    next(error);
  }
};

