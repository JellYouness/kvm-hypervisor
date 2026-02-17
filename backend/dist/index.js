"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const helmet_1 = __importDefault(require("helmet"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const https_1 = __importDefault(require("https"));
const http_1 = __importDefault(require("http"));
const fs_1 = __importDefault(require("fs"));
const env_1 = require("./config/env");
const health_1 = __importDefault(require("./routes/health"));
const auth_1 = __importDefault(require("./routes/auth"));
const protected_1 = __importDefault(require("./routes/protected"));
const vms_1 = __importDefault(require("./routes/vms"));
const host_1 = __importDefault(require("./routes/host"));
const alerts_1 = __importDefault(require("./routes/alerts"));
const errorHandler_1 = require("./middlewares/errorHandler");
const notFound_1 = require("./middlewares/notFound");
const sockets_1 = require("./sockets");
const alertsService_1 = require("./services/alertsService");
const realtimeService_1 = require("./services/realtimeService");
const app = (0, express_1.default)();
// Security middleware
app.use((0, helmet_1.default)());
// Rate limiting
const limiter = (0, express_rate_limit_1.default)({
    windowMs: env_1.config.rateLimit.windowMs,
    max: env_1.config.rateLimit.max,
    message: 'Too many requests from this IP, please try again later.',
});
app.use('/api/', limiter);
// Body parsing middleware
app.use(express_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
// CORS configuration
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', env_1.config.cors.origin);
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    res.header('Access-Control-Allow-Credentials', 'true');
    if (req.method === 'OPTIONS') {
        res.sendStatus(200);
        return;
    }
    next();
});
// Routes
app.use('/health', health_1.default);
app.use('/api/health', health_1.default);
// Authentication routes
app.use('/api/auth', auth_1.default);
// Protected routes (require authentication)
app.use('/api/protected', protected_1.default);
// VM routes (require authentication, admin for actions)
// Mount at both /vms and /api/vms for compatibility
app.use('/vms', vms_1.default);
app.use('/api/vms', vms_1.default);
// Host monitoring routes (require authentication)
app.use('/api/host', host_1.default);
// Alerts routes (require authentication)
app.use('/api/alerts', alerts_1.default);
// 404 handler
app.use(notFound_1.notFoundHandler);
// Error handler (must be last)
app.use(errorHandler_1.errorHandler);
// Create server (HTTP or HTTPS)
const createServer = () => {
    if (env_1.config.https.enabled && env_1.config.https.keyPath && env_1.config.https.certPath) {
        try {
            const key = fs_1.default.readFileSync(env_1.config.https.keyPath, 'utf8');
            const cert = fs_1.default.readFileSync(env_1.config.https.certPath, 'utf8');
            return https_1.default.createServer({ key, cert }, app);
        }
        catch (error) {
            console.error('Failed to load HTTPS certificates, falling back to HTTP:', error);
            return http_1.default.createServer(app);
        }
    }
    return http_1.default.createServer(app);
};
const server = createServer();
// Initialize Socket.IO
(0, sockets_1.initializeSocketIO)(server);
// Start server
const startServer = () => {
    server.listen(env_1.config.port, () => {
        const protocol = env_1.config.https.enabled ? 'https' : 'http';
        console.log(`🚀 Server running on ${protocol}://localhost:${env_1.config.port}`);
        console.log(`📊 Environment: ${env_1.config.nodeEnv}`);
        console.log(`🔒 HTTPS: ${env_1.config.https.enabled ? 'Enabled' : 'Disabled'}`);
        console.log(`🔔 Socket.IO initialized`);
        // Start alert evaluation
        (0, alertsService_1.startAlertEvaluation)();
        console.log(`⚠️  Alert evaluation started`);
        // Start real-time updates
        (0, realtimeService_1.startRealtimeUpdates)();
        console.log(`📡 Real-time updates started`);
    });
};
// Handle graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM signal received: closing HTTP server');
    (0, alertsService_1.stopAlertEvaluation)();
    (0, realtimeService_1.stopRealtimeUpdates)();
    server.close(() => {
        console.log('HTTP server closed');
        process.exit(0);
    });
});
process.on('SIGINT', () => {
    console.log('SIGINT signal received: closing HTTP server');
    (0, alertsService_1.stopAlertEvaluation)();
    (0, realtimeService_1.stopRealtimeUpdates)();
    server.close(() => {
        console.log('HTTP server closed');
        process.exit(0);
    });
});
// Start the server
startServer();
exports.default = app;
//# sourceMappingURL=index.js.map