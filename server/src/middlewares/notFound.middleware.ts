import { Request, Response } from 'express';
import { HttpStatus } from '@/shared/http/httpStatus';

export function notFound(req: Request, res: Response): void {
  res.status(HttpStatus.NOT_FOUND).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}
