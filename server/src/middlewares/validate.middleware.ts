import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { ValidationError, FieldError } from '@/shared/errors';

type RequestPart = 'body' | 'query' | 'params';

/**
 * Validate and coerce a request part against a Zod schema. On success the
 * parsed value replaces the raw input so downstream code is fully typed.
 */
export function validate(schema: ZodSchema, part: RequestPart = 'body') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[part]);
    if (!result.success) {
      throw new ValidationError(mapZodErrors(result.error));
    }
    // Reassign the validated, typed payload.
    (req as Record<RequestPart, unknown>)[part] = result.data;
    next();
  };
}

function mapZodErrors(error: ZodError): FieldError[] {
  return error.issues.map((issue) => ({
    field: issue.path.join('.') || '(root)',
    message: issue.message,
  }));
}
