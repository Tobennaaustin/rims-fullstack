import { Request, Response, NextFunction } from 'express';
import { MongoServerError } from 'mongodb';
import mongoose from 'mongoose';
import { AppError, FieldError } from '@/shared/errors';
import { HttpStatus } from '@/shared/http/httpStatus';
import { logger } from '@/shared/utils/logger';
import { env } from '@/config/env';

/** Convert known infrastructure errors into client-safe AppErrors. */
function normalize(err: unknown): AppError {
  if (err instanceof AppError) return err;

  // Mongoose schema validation
  if (err instanceof mongoose.Error.ValidationError) {
    const errors: FieldError[] = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return new AppError('Validation failed', HttpStatus.UNPROCESSABLE_ENTITY, errors);
  }

  // Invalid ObjectId / cast
  if (err instanceof mongoose.Error.CastError) {
    return new AppError(`Invalid value for "${err.path}"`, HttpStatus.BAD_REQUEST);
  }

  // Duplicate key
  if (err instanceof MongoServerError && err.code === 11000) {
    const field = Object.keys(err.keyValue ?? { value: '' })[0];
    return new AppError(`A record with that ${field} already exists`, HttpStatus.CONFLICT);
  }

  return new AppError('Internal server error', HttpStatus.INTERNAL_SERVER_ERROR);
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  const appError = normalize(err);

  if (!appError.isOperational || appError.statusCode >= 500) {
    logger.error('Unhandled error', {
      message: (err as Error)?.message,
      path: req.path,
      method: req.method,
      stack: (err as Error)?.stack,
    });
  }

  res.status(appError.statusCode).json({
    success: false,
    message: appError.message,
    ...(appError.errors ? { errors: appError.errors } : {}),
    ...(env.isProd ? {} : { stack: (err as Error)?.stack }),
  });
}
