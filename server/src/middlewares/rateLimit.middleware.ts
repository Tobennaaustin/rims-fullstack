import rateLimit from 'express-rate-limit';
import { HttpStatus } from '@/shared/http/httpStatus';

const message = { success: false, message: 'Too many requests, please try again later.' };

/** Global API limiter (NFR-SEC-4). */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  statusCode: HttpStatus.TOO_MANY_REQUESTS,
  message,
});

/** Stricter limiter for auth endpoints to slow credential-stuffing. */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  statusCode: HttpStatus.TOO_MANY_REQUESTS,
  message,
});
