import express, { Application } from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import https from "https";
import http from "http";
import fs from "fs";
import { config } from "./config/env";
import healthRouter from "./routes/health";
import authRouter from "./routes/auth";
import protectedRouter from "./routes/protected";
import vmsRouter from "./routes/vms";
import hostRouter from "./routes/host";
import alertsRouter from "./routes/alerts";
import { errorHandler } from "./middlewares/errorHandler";
import { notFoundHandler } from "./middlewares/notFound";
import { initializeSocketIO } from "./sockets";
import {
  startAlertEvaluation,
  stopAlertEvaluation,
} from "./services/alertsService";
import {
  startRealtimeUpdates,
  stopRealtimeUpdates,
} from "./services/realtimeService";

const app: Application = express();

// Security middleware
app.use(helmet());

// Rate limiting
const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  message: "Too many requests from this IP, please try again later.",
});
app.use("/api/", limiter);

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS configuration
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", config.cors.origin);
  res.header(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, DELETE, PATCH, OPTIONS",
  );
  res.header(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept, Authorization, X-Connection-Id",
  );
  res.header("Access-Control-Allow-Credentials", "true");

  if (req.method === "OPTIONS") {
    res.sendStatus(200);
    return;
  }
  next();
});

// Routes
app.use("/health", healthRouter);
app.use("/api/health", healthRouter);

// Authentication routes
app.use("/api/auth", authRouter);

// Protected routes (require authentication)
app.use("/api/protected", protectedRouter);

// VM routes (require authentication, admin for actions)
// Mount at both /vms and /api/vms for compatibility
app.use("/vms", vmsRouter);
app.use("/api/vms", vmsRouter);

// Host monitoring routes (require authentication)
app.use("/api/host", hostRouter);

// Alerts routes (require authentication)
app.use("/api/alerts", alertsRouter);

// 404 handler
app.use(notFoundHandler);

// Error handler (must be last)
app.use(errorHandler);

// Create server (HTTP or HTTPS)
const createServer = () => {
  if (config.https.enabled && config.https.keyPath && config.https.certPath) {
    try {
      const key = fs.readFileSync(config.https.keyPath, "utf8");
      const cert = fs.readFileSync(config.https.certPath, "utf8");
      return https.createServer({ key, cert }, app);
    } catch (error) {
      console.error(
        "Failed to load HTTPS certificates, falling back to HTTP:",
        error,
      );
      return http.createServer(app);
    }
  }
  return http.createServer(app);
};

const server = createServer();

// Initialize Socket.IO
initializeSocketIO(server);

// Start server
const startServer = () => {
  server.listen(config.port, () => {
    const protocol = config.https.enabled ? "https" : "http";
    console.log(`🚀 Server running on ${protocol}://localhost:${config.port}`);
    console.log(`📊 Environment: ${config.nodeEnv}`);
    console.log(`🔒 HTTPS: ${config.https.enabled ? "Enabled" : "Disabled"}`);
    console.log(`🔔 Socket.IO initialized`);

    // Start alert evaluation
    startAlertEvaluation();
    console.log(`⚠️  Alert evaluation started`);

    // Start real-time updates
    startRealtimeUpdates();
    console.log(`📡 Real-time updates started`);
  });
};

// Handle graceful shutdown
process.on("SIGTERM", () => {
  console.log("SIGTERM signal received: closing HTTP server");
  stopAlertEvaluation();
  stopRealtimeUpdates();
  server.close(() => {
    console.log("HTTP server closed");
    process.exit(0);
  });
});

process.on("SIGINT", () => {
  console.log("SIGINT signal received: closing HTTP server");
  stopAlertEvaluation();
  stopRealtimeUpdates();
  server.close(() => {
    console.log("HTTP server closed");
    process.exit(0);
  });
});

// Start the server
startServer();

export default app;
