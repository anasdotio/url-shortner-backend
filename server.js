import app from './src/app.js';
import { connectDB, disconnectDB } from './src/config/database.js';
import logger from './src/config/logger.js';
import { connectRedis } from './src/config/redis.js';

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    connectDB();
    await connectRedis();
    app.listen(PORT, () => {
      logger.info('server started', { port: PORT });
    });
  } catch (error) {
    disconnectDB();
    logger.error('Failed to start server', { error: error.message });
    process.exit(1);
  }
};

startServer();
