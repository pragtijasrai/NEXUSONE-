
/**
 * NexusOne Backend - Server Entry Point
 *
 * Responsibilities:
 * - Creates HTTP server from Express app
 * - Attaches Socket.IO for real-time communication
 * - Runs scheduled maintenance jobs
 * - Handles graceful shutdown
 * - Handles server startup errors
 */

import { createServer } from 'http';
import app from './app.js';

import { env } from './config/env.js';
import { pool } from './config/db.js';
import { logger } from './utils/logger.js';
import { initSocket } from './sockets/index.js';

import { purgeExpired as purgeRefreshTokens } from './models/tokenModel.js';

// Create HTTP server
const httpServer = createServer(app);

// Initialize Socket.IO
initSocket(httpServer);

logger.info('Socket.IO server initialized');

/* ─────────────────────────────────────
   Scheduled Maintenance Jobs
───────────────────────────────────── */

async function runMaintenanceJobs() {
  try {
    await purgeRefreshTokens();
    logger.info('Maintenance jobs completed successfully');
  } catch (err) {
    logger.error({ err }, 'Maintenance job failed');
  }
}

// Run maintenance once on startup
runMaintenanceJobs();

// Run maintenance every 6 hours
const maintenanceInterval = setInterval(
  runMaintenanceJobs,
  6 * 60 * 60 * 1000
);

/* ─────────────────────────────────────
   Start HTTP Server
───────────────────────────────────── */

httpServer.on('error', (err) => {
  logger.error({ err }, 'HTTP server error');
  process.exit(1);
});

httpServer.listen(env.port, '0.0.0.0', () => {
  logger.info(
    `NexusOne API listening on port ${env.port}`
  );

  logger.info(
    `API Base URL: /api/v1`
  );

  logger.info(
    'Socket.IO server is ready'
  );
});

/* ─────────────────────────────────────
   Graceful Shutdown
───────────────────────────────────── */

let isShuttingDown = false;

async function shutdown(signal) {
  if (isShuttingDown) return;

  isShuttingDown = true;

  logger.info(
    `${signal} received. Shutting down NexusOne gracefully...`
  );

  clearInterval(maintenanceInterval);

  httpServer.close(async () => {
    logger.info('HTTP server closed');

    try {
      await pool.end();
      logger.info('Database connection pool closed');
    } catch (err) {
      logger.error({ err }, 'Error closing database pool');
    }

    process.exit(0);
  });
}

// Handle shutdown signals
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

// Handle unexpected errors
process.on('unhandledRejection', (err) => {
  logger.error({ err }, 'Unhandled promise rejection');
});

process.on('uncaughtException', (err) => {
  logger.error({ err }, 'Uncaught exception');
  shutdown('UNCAUGHT_EXCEPTION');
});
