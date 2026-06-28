import { Response } from 'express';
import { HttpStatus } from './httpStatus';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/** Uniform success-response helpers so every controller returns the same envelope. */
export const ApiResponse = {
  ok<T>(res: Response, data: T, message = 'Success', meta?: PaginationMeta): Response {
    return res.status(HttpStatus.OK).json({ success: true, message, data, ...(meta ? { meta } : {}) });
  },

  created<T>(res: Response, data: T, message = 'Created'): Response {
    return res.status(HttpStatus.CREATED).json({ success: true, message, data });
  },

  noContent(res: Response): Response {
    return res.status(HttpStatus.NO_CONTENT).send();
  },
};
