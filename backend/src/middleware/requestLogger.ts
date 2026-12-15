import { randomUUID } from 'crypto';
import pinoHttp from 'pino-http';
import { logger } from '../config/logger';

/**
 * pino-http request logging. Secrets (authorization, password, passwordHash, token)
 * are redacted by the shared logger config. The generated request id is exposed as
 * `req.id`, returned in the X-Request-Id header, and included in error responses.
 */
export const requestLogger = pinoHttp({
  logger,
  genReqId: (_req, res) => {
    const id = randomUUID();
    res.setHeader('X-Request-Id', id);
    return id;
  },
  customLogLevel: (_req, res, err) => {
    if (err || res.statusCode >= 500) return 'error';
    if (res.statusCode >= 400) return 'warn';
    return 'info';
  },
});
