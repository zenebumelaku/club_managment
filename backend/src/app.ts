import cors from 'cors';
import express, { type Express } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';
import { requestLogger } from './middleware/requestLogger';
import apiRouter from './routes';
import { getRequestId, sendError } from './utils/apiResponse';

export function createApp(): Express {
  const app = express();
  app.disable('x-powered-by');
  // Behind a reverse proxy (nginx, a PaaS, ...)? Add: app.set('trust proxy', 1) so rate limiting sees real IPs.

  app.use(requestLogger);
  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow non-browser clients (no Origin header) and configured origins only.
        callback(null, !origin || env.corsOrigins.includes(origin));
      },
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  );
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 300,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      skip: () => env.isTest,
      handler: (req, res) => {
        sendError(res, {
          statusCode: 429,
          code: 'RATE_LIMITED',
          message: 'Too many requests, please try again later',
          requestId: getRequestId(req),
        });
      },
    }),
  );
  app.use(express.json({ limit: '100kb' }));

  app.use(env.API_PREFIX, apiRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

export const app = createApp();
