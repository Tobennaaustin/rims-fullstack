import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { env } from '@/config/env';
import { apiRouter } from '@/routes';
import { apiLimiter, errorHandler, notFound } from '@/middlewares';

export function createApp(): Application {
  const app = express();

  // Security & parsing
  app.use(helmet());
  app.use(
    cors({
      origin: env.clientOrigin.split(',').map((o) => o.trim()),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  if (!env.isProd) app.use(morgan('dev'));

  // Trust the first proxy (Render/Vercel) so req.ip and rate-limit work.
  app.set('trust proxy', 1);

  // Rate limiting + routes
  app.use(env.apiPrefix, apiLimiter, apiRouter);

  // 404 + centralised error handling (must be last)
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
