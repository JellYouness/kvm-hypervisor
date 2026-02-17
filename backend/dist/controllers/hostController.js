"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getHostStatusController = void 0;
const hostService_1 = require("../services/hostService");
/**
 * GET /host/status
 * Get host system metrics
 */
const getHostStatusController = async (_req, res, next) => {
    try {
        const startTime = Date.now();
        const metrics = await (0, hostService_1.getHostMetrics)();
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
    }
    catch (error) {
        next(error);
    }
};
exports.getHostStatusController = getHostStatusController;
//# sourceMappingURL=hostController.js.map