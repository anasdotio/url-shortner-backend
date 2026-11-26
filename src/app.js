dotenv.config();

import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { randomUUID, randomUUIDv7 } from 'node:crypto';

import ApiError from './utils/api-error.js';
import apiResponse from './utils/api-response.js';
import globalErrorHandler from './middleware/global-error-handler.js';
import config from './config/index.js';
import authRouter from './routes/auth.service.js';
import urlRouter from './routes/url.route.js';
import redisClient from './config/redis.js';
import logger from './config/logger.js';

const app = express();

// Middleware
app.use(helmet());

// 1. Request ID + child logger (must be first)
app.use((req, res, next) => {
  req.id = req.headers['x-request-id'] || randomUUIDv7();
  req.log = logger.child({ requestId: req.id });
  res.setHeader('x-request-id', req.id);
  next();
});

// 2. Access logs (JSON) -> Winston
app.use(
  morgan(
    (tokens, req, res) =>
      JSON.stringify({
        method: tokens.method(req, res),
        url: tokens.url(req, res),
        status: Number(tokens.status(req, res)),
        responseTimeMs: Number(tokens['response-time'](req, res)),
        contentLength: tokens.res(req, res, 'content-length'),
        requestId: req.id,
      }),
    { stream: { write: (m) => logger.http('request', JSON.parse(m)) } }
  )
);

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || '*',
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(`${config.apiPrefix}/auth`, authRouter);
app.use(`${config.apiPrefix}/url`, urlRouter);

// Routes
app.get('/redis', async (req, res) => {
  const ping = await redisClient.ping();

  return res.status(200).json(
    apiResponse({
      data: { ping },
      message: 'Redis ping successful',
    })
  );
});

app.get('/health', (req, res) => {
  req.log.info('health check', { path: req.originalUrl });

  res.status(200).json(
    apiResponse({
      data: { status: 'ok', timestamp: new Date().toISOString() },
      message: 'Service healthy',
    })
  );
});

// 4. 404 handler
app.use((req, res) => {
  req.log.warn('route not found', { path: req.originalUrl });
  res.status(404).json({ error: 'Not found' });
});

app.use((req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.originalUrl}`));
});

app.use(globalErrorHandler);

export default app;
