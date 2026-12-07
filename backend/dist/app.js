"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
exports.createApp = createApp;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const swagger_ui_express_1 = __importDefault(require("swagger-ui-express"));
const env_1 = require("./config/env");
const openapi_1 = require("./docs/openapi");
const error_middleware_1 = require("./middleware/error.middleware");
const apiResponse_1 = require("./utils/apiResponse");
const auth_routes_1 = require("./routes/auth.routes");
const movie_routes_1 = require("./routes/movie.routes");
const theatre_routes_1 = require("./routes/theatre.routes");
const show_routes_1 = require("./routes/show.routes");
const booking_routes_1 = require("./routes/booking.routes");
const payment_routes_1 = require("./routes/payment.routes");
const user_routes_1 = require("./routes/user.routes");
const admin_routes_1 = require("./routes/admin.routes");
function createApp() {
    const app = (0, express_1.default)();
    app.disable('x-powered-by');
    if (env_1.env.isProduction)
        app.set('trust proxy', 1);
    app.use((0, helmet_1.default)({
        crossOriginResourcePolicy: { policy: 'cross-origin' },
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'", "'unsafe-inline'"],
                styleSrc: ["'self'", "'unsafe-inline'"],
                imgSrc: ["'self'", 'data:', 'https:'],
                connectSrc: ["'self'", ...env_1.env.corsOrigins],
            },
        },
    }));
    const allowedOrigins = new Set(env_1.env.corsOrigins);
    app.use((0, cors_1.default)({
        origin(origin, callback) {
            if (!origin || allowedOrigins.has(origin))
                return callback(null, true);
            return callback(new apiResponse_1.ApiError(403, `Origin ${origin} is not allowed by CORS.`, 'CORS_NOT_ALLOWED'));
        },
        credentials: false,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
        maxAge: 86400,
    }));
    // Razorpay webhooks must be verified against the exact raw body, so this
    // route is mounted before the JSON body parser.
    app.use('/api/payments/webhook', payment_routes_1.paymentWebhookRouter);
    app.use(express_1.default.json({ limit: '1mb' }));
    app.use(express_1.default.urlencoded({ extended: false, limit: '1mb' }));
    if (!env_1.env.isTest) {
        app.use((req, res, next) => {
            const startedAt = Date.now();
            res.on('finish', () => {
                // eslint-disable-next-line no-console
                console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - startedAt}ms)`);
            });
            next();
        });
    }
    const globalLimiter = (0, express_rate_limit_1.default)({
        windowMs: 15 * 60 * 1000,
        limit: 400,
        standardHeaders: 'draft-7',
        legacyHeaders: false,
        skip: (req) => env_1.env.isTest || req.path === '/health' || req.path === '/api/health' || req.path.startsWith('/api/docs'),
        message: {
            success: false,
            message: 'Too many requests. Please slow down.',
            errorCode: 'RATE_LIMITED',
        },
    });
    app.use('/api', globalLimiter);
    const health = (_req, res) => res.json({
        success: true,
        message: 'NEXTROW API is running',
        data: {
            status: 'ok',
            environment: env_1.env.NODE_ENV,
            paymentProvider: env_1.env.razorpayEnabled ? 'razorpay' : 'mock',
            timestamp: new Date().toISOString(),
        },
    });
    app.get('/health', health);
    app.get('/api/health', health);
    app.use('/api/auth', auth_routes_1.authRouter);
    app.use('/api/movies', movie_routes_1.movieRouter);
    app.use('/api/cities', theatre_routes_1.cityRouter);
    app.use('/api/theatres', theatre_routes_1.theatreRouter);
    app.use('/api/shows', show_routes_1.showRouter);
    app.use('/api/bookings', booking_routes_1.bookingRouter);
    app.use('/api/payments', payment_routes_1.paymentRouter);
    app.use('/api/users', user_routes_1.userRouter);
    app.use('/api/admin', admin_routes_1.adminRouter);
    app.get('/api/openapi.json', (_req, res) => res.json(openapi_1.openApiDocument));
    app.use('/api/docs', swagger_ui_express_1.default.serve, swagger_ui_express_1.default.setup(openapi_1.openApiDocument, {
        customSiteTitle: 'NEXTROW API Docs',
        swaggerOptions: { persistAuthorization: true },
    }));
    app.get('/', (_req, res) => {
        res.json({
            success: true,
            message: 'NEXTROW Movie Ticket Booking API',
            data: { docs: '/api/docs', health: '/api/health' },
        });
    });
    app.use(error_middleware_1.notFoundHandler);
    app.use(error_middleware_1.errorHandler);
    return app;
}
exports.app = createApp();
exports.default = exports.app;
//# sourceMappingURL=app.js.map