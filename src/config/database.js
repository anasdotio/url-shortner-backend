import mongoose from 'mongoose';
import dotenv from 'dotenv';
import logger from './logger.js';

dotenv.config();

export const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/mydb';

    await mongoose.connect(mongoUri);

    logger.info('MongoDB connected successfully');
    return mongoose.connection;
  } catch (error) {
    logger.error('Error connecting to MongoDB:', { error: error.message });

    process.exit(1);
  }
};

export const disconnectDB = async () => {
  try {
    await mongoose.disconnect();

    logger.info('MongoDB disconnected successfully');
  } catch (error) {
    logger.error('Error disconnecting from MongoDB:', { error: error.message });
  }
};

export default mongoose;
