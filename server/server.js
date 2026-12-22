const http = require('http');
const env = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');
const initSocket = require('./sockets');
const { ensureDefaultAchievements } = require('./services/achievementService');

const startServer = async () => {
  try {
    await connectDB();
    await ensureDefaultAchievements();

    const server = http.createServer(app);
    initSocket(server);

    server.listen(env.port, () => {
      console.log(`[server] FocusMate API listening on port ${env.port} (${env.nodeEnv})`);
      console.log(`[server] Allowed client origins: ${env.clientUrls.join(', ')}`);
    });

    const shutdown = (signal) => {
      console.log(`[server] ${signal} received, shutting down gracefully...`);
      server.close(() => {
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    console.error(`[server] Startup failed: ${err.message}`);
    process.exit(1);
  }
};

startServer();
