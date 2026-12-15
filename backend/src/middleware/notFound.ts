import type { RequestHandler } from 'express';
import { getRequestId, sendError } from '../utils/apiResponse';

export const notFound: RequestHandler = (req, res) => {
  sendError(res, {
    statusCode: 404,
    code: 'NOT_FOUND',
    message: `Route not found: ${req.method} ${req.originalUrl.split('?')[0]}`,
    requestId: getRequestId(req),
  });
};
