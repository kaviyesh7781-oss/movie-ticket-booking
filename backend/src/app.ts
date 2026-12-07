import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { openApiDocument } from './docs/openapi';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';
import { ApiError } from './utils/apiResponse';
import { authRouter } from './routes/auth.routes';
import { movieRouter } from './routes/movie.routes';
import { cityRouter, theatreRouter } from './routes/theatre.routes';
import { showRouter } from './routes/show.routes';
import { bookingRouter } from './routes/booking.routes';
import { paymentRouter, paymentWebhookRouter } from './routes/payment.routes';
import { userRouter } from './routes/user.routes';
import { adminRouter } from './routes/admin.routes';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  if (env.isProduction) app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'https:'],
          connectSrc: ["'self'", ...env.corsOrigins],
        },
      },
    }),
  );

  const allowedOrigins = new Set(env.corsOrigins);
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) return callback(null, true);
        return callback(
          new ApiError(403, `Origin ${origin} is not allowed by CORS.`, 'CORS_NOT_ALLOWED'),
        );
      },
      credentials: false,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      maxAge: 86400,
    }),
  );

  // Razorpay webhooks must be verified against the exact raw body, so this
  // route is mounted before the JSON body parser.
  app.use('/api/payments/webhook', paymentWebhookRouter);

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));

  if (!env.isTest) {
    app.use((req, res, next) => {
      const startedAt = Date.now();
      res.on('finish', () => {
        // eslint-disable-next-line no-console
        console.log(
          `${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - startedAt}ms)`,
        );
      });
      next();
    });
  }

  const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 400,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: (req) =>
      env.isTest || req.path === '/health' || req.path === '/api/health' || req.path.startsWith('/api/docs'),
    message: {
      success: false,
      message: 'Too many requests. Please slow down.',
      errorCode: 'RATE_LIMITED',
    },
  });
  app.use('/api', globalLimiter);

  const health = (_req: express.Request, res: express.Response) =>
    res.json({
      success: true,
      message: 'NEXTROW API is running',
      data: {
        status: 'ok',
        environment: env.NODE_ENV,
        paymentProvider: env.razorpayEnabled ? 'razorpay' : 'mock',
        timestamp: new Date().toISOString(),
      },
    });
  app.get('/health', health);
  app.get('/api/health', health);

  app.use('/api/auth', authRouter);
  app.use('/api/movies', movieRouter);
  app.use('/api/cities', cityRouter);
  app.use('/api/theatres', theatreRouter);
  app.use('/api/shows', showRouter);
  app.use('/api/bookings', bookingRouter);
  app.use('/api/payments', paymentRouter);
  app.use('/api/users', userRouter);
  app.use('/api/admin', adminRouter);

  app.get('/api/openapi.json', (_req, res) => res.json(openApiDocument));
  app.use(
    '/api/docs',
    swaggerUi.serve,
    swaggerUi.setup(openApiDocument, {
      customSiteTitle: 'NEXTROW API Docs',
      swaggerOptions: { persistAuthorization: true },
    }),
  );

  app.get('/', (_req, res) => {
    res.json({
      success: true,
      message: 'NEXTROW Movie Ticket Booking API',
      data: { docs: '/api/docs', health: '/api/health' },
    });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export const app = createApp();
export default app;
