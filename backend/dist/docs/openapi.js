"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.openApiDocument = void 0;
/**
 * Hand-authored OpenAPI 3 document. Kept in code so it ships with the build.
 */
exports.openApiDocument = {
    openapi: '3.0.3',
    info: {
        title: 'NEXTROW — Movie Ticket Booking API',
        version: '1.0.0',
        description: 'REST API for browsing movies, showtimes, seat availability, concurrency-safe seat locking, bookings, payments and admin management.',
    },
    servers: [{ url: '/api', description: 'API root' }],
    tags: [
        { name: 'Auth' },
        { name: 'Movies' },
        { name: 'Cities & Theatres' },
        { name: 'Shows' },
        { name: 'Seats' },
        { name: 'Bookings' },
        { name: 'Payments' },
        { name: 'Users' },
        { name: 'Admin' },
    ],
    components: {
        securitySchemes: {
            bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
        },
        schemas: {
            Success: {
                type: 'object',
                properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string' },
                    data: {},
                    pagination: {
                        type: 'object',
                        properties: {
                            page: { type: 'integer' },
                            limit: { type: 'integer' },
                            total: { type: 'integer' },
                            totalPages: { type: 'integer' },
                        },
                    },
                },
            },
            Error: {
                type: 'object',
                properties: {
                    success: { type: 'boolean', example: false },
                    message: { type: 'string' },
                    errorCode: { type: 'string', example: 'SEATS_UNAVAILABLE' },
                },
            },
        },
        responses: {
            Unauthorized: {
                description: 'Authentication required',
                content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
            },
            NotFound: {
                description: 'Not found',
                content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
            },
        },
    },
    paths: {
        '/health': {
            get: { tags: ['Auth'], summary: 'Health check', responses: { '200': { description: 'OK' } } },
        },
        '/auth/register': {
            post: {
                tags: ['Auth'],
                summary: 'Register a user',
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['name', 'email', 'phone', 'password'],
                                properties: {
                                    name: { type: 'string', example: 'Test User' },
                                    email: { type: 'string', example: 'user@example.com' },
                                    phone: { type: 'string', example: '9876543210' },
                                    password: { type: 'string', example: 'Password123' },
                                },
                            },
                        },
                    },
                },
                responses: { '201': { description: 'Account created' }, '409': { description: 'Email exists' } },
            },
        },
        '/auth/login': {
            post: {
                tags: ['Auth'],
                summary: 'Log in and receive a JWT',
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['email', 'password'],
                                properties: {
                                    email: { type: 'string' },
                                    password: { type: 'string' },
                                },
                            },
                        },
                    },
                },
                responses: { '200': { description: 'Logged in' }, '401': { description: 'Invalid credentials' } },
            },
        },
        '/auth/me': {
            get: {
                tags: ['Auth'],
                summary: 'Current user profile',
                security: [{ bearerAuth: [] }],
                responses: {
                    '200': { description: 'Profile' },
                    '401': { $ref: '#/components/responses/Unauthorized' },
                },
            },
        },
        '/auth/logout': {
            post: {
                tags: ['Auth'],
                summary: 'Revoke all JWTs for this user',
                security: [{ bearerAuth: [] }],
                responses: { '200': { description: 'Signed out' } },
            },
        },
        '/movies': {
            get: {
                tags: ['Movies'],
                summary: 'List movies with search, filtering and pagination',
                parameters: [
                    { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
                    { name: 'limit', in: 'query', schema: { type: 'integer', default: 12 } },
                    { name: 'query', in: 'query', schema: { type: 'string' } },
                    { name: 'genre', in: 'query', schema: { type: 'string', example: 'ACTION' } },
                    { name: 'language', in: 'query', schema: { type: 'string', example: 'TAMIL' } },
                    { name: 'cityId', in: 'query', schema: { type: 'integer' } },
                    { name: 'status', in: 'query', schema: { type: 'string', enum: ['NOW_SHOWING', 'COMING_SOON'] } },
                ],
                responses: { '200': { description: 'Movie list' } },
            },
        },
        '/movies/now-showing': {
            get: { tags: ['Movies'], summary: 'Now-showing movies', responses: { '200': { description: 'List' } } },
        },
        '/movies/coming-soon': {
            get: { tags: ['Movies'], summary: 'Coming-soon movies', responses: { '200': { description: 'List' } } },
        },
        '/movies/search': {
            get: {
                tags: ['Movies'],
                summary: 'Search by title',
                parameters: [{ name: 'query', in: 'query', required: true, schema: { type: 'string' } }],
                responses: { '200': { description: 'Results' }, '422': { description: 'Validation error' } },
            },
        },
        '/movies/{id}': {
            get: {
                tags: ['Movies'],
                summary: 'Movie details',
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: {
                    '200': { description: 'Movie' },
                    '404': { $ref: '#/components/responses/NotFound' },
                },
            },
        },
        '/cities': {
            get: { tags: ['Cities & Theatres'], summary: 'Active cities', responses: { '200': { description: 'Cities' } } },
        },
        '/theatres': {
            get: {
                tags: ['Cities & Theatres'],
                summary: 'Theatres, optionally filtered by city/movie/date',
                parameters: [
                    { name: 'cityId', in: 'query', schema: { type: 'integer' } },
                    { name: 'movieId', in: 'query', schema: { type: 'integer' } },
                    { name: 'date', in: 'query', schema: { type: 'string', format: 'date' } },
                ],
                responses: { '200': { description: 'Theatres' } },
            },
        },
        '/theatres/{id}': {
            get: {
                tags: ['Cities & Theatres'],
                summary: 'Theatre details and screens',
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Theatre' }, '404': { $ref: '#/components/responses/NotFound' } },
            },
        },
        '/shows': {
            get: {
                tags: ['Shows'],
                summary: 'Shows filtered by movie, city, theatre and date',
                parameters: [
                    { name: 'movieId', in: 'query', schema: { type: 'integer' } },
                    { name: 'cityId', in: 'query', schema: { type: 'integer' } },
                    { name: 'theatreId', in: 'query', schema: { type: 'integer' } },
                    { name: 'date', in: 'query', schema: { type: 'string', format: 'date' } },
                ],
                responses: { '200': { description: 'Shows' } },
            },
        },
        '/shows/{id}': {
            get: {
                tags: ['Shows'],
                summary: 'Show details',
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Show' }, '404': { $ref: '#/components/responses/NotFound' } },
            },
        },
        '/shows/{showId}/seats': {
            get: {
                tags: ['Seats'],
                summary: 'Seat availability for a show (public, with optional viewer info)',
                parameters: [{ name: 'showId', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Seats and summary' } },
            },
        },
        '/shows/{showId}/seats/lock': {
            post: {
                tags: ['Seats'],
                summary: 'Temporarily lock up to 8 seats for 5 minutes',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'showId', in: 'path', required: true, schema: { type: 'integer' } }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['seatIds'],
                                properties: {
                                    seatIds: { type: 'array', items: { type: 'integer' }, example: [1, 2, 3] },
                                },
                            },
                        },
                    },
                },
                responses: {
                    '201': { description: 'Seats locked' },
                    '409': { description: 'Seats unavailable / already locked' },
                },
            },
            delete: {
                tags: ['Seats'],
                summary: "Release the current user's locks for this show",
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'showId', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Locks released' } },
            },
        },
        '/bookings': {
            post: {
                tags: ['Bookings'],
                summary: 'Create a pending booking from your locked seats',
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['showId', 'seatIds'],
                                properties: {
                                    showId: { type: 'integer', example: 1 },
                                    seatIds: { type: 'array', items: { type: 'integer' }, example: [1, 2, 3] },
                                },
                            },
                        },
                    },
                },
                responses: {
                    '201': { description: 'Booking created with server-calculated amounts' },
                    '409': { description: 'Seat hold invalid or expired' },
                },
            },
            get: {
                tags: ['Bookings'],
                summary: "Authenticated user's booking history",
                security: [{ bearerAuth: [] }],
                responses: { '200': { description: 'Bookings' } },
            },
        },
        '/bookings/{id}': {
            get: {
                tags: ['Bookings'],
                summary: 'Booking details (owner or admin)',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: {
                    '200': { description: 'Booking' },
                    '403': { description: 'Not the owner' },
                    '404': { $ref: '#/components/responses/NotFound' },
                },
            },
        },
        '/bookings/{id}/cancel': {
            post: {
                tags: ['Bookings'],
                summary: 'Cancel a booking (paid bookings up to 2 hours before showtime)',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Cancelled' }, '409': { description: 'Cancellation not allowed' } },
            },
        },
        '/bookings/{id}/ticket': {
            get: {
                tags: ['Bookings'],
                summary: 'Confirmed ticket with signed QR code',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Ticket and qrDataUrl' }, '409': { description: 'Payment not confirmed' } },
            },
        },
        '/payments/create-order': {
            post: {
                tags: ['Payments'],
                summary: 'Create a Razorpay order (or mock order when credentials are absent)',
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['bookingId'],
                                properties: { bookingId: { type: 'integer', example: 1 } },
                            },
                        },
                    },
                },
                responses: { '201': { description: 'Order created' } },
            },
        },
        '/payments/verify': {
            post: {
                tags: ['Payments'],
                summary: 'Verify payment signature/server order and confirm the booking',
                security: [{ bearerAuth: [] }],
                responses: {
                    '200': { description: 'Verified and confirmed' },
                    '400': { description: 'Signature/amount verification failed' },
                },
            },
        },
        '/payments/{id}/status': {
            get: {
                tags: ['Payments'],
                summary: 'Payment status',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Status' } },
            },
        },
        '/payments/webhook': {
            post: {
                tags: ['Payments'],
                summary: 'Razorpay webhook (raw body + x-razorpay-signature)',
                responses: { '200': { description: 'Acknowledged' } },
            },
        },
        '/users/me': {
            patch: {
                tags: ['Users'],
                summary: 'Update profile',
                security: [{ bearerAuth: [] }],
                responses: { '200': { description: 'Updated' } },
            },
        },
        '/admin/dashboard': {
            get: {
                tags: ['Admin'],
                summary: 'Dashboard statistics',
                security: [{ bearerAuth: [] }],
                responses: { '200': { description: 'Stats' }, '403': { description: 'Admin only' } },
            },
        },
        '/admin/movies': {
            post: {
                tags: ['Admin'],
                summary: 'Create a movie',
                security: [{ bearerAuth: [] }],
                responses: { '201': { description: 'Created' } },
            },
        },
        '/admin/movies/{id}': {
            put: {
                tags: ['Admin'],
                summary: 'Update a movie',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Updated' } },
            },
            delete: {
                tags: ['Admin'],
                summary: 'Safely deactivate a movie',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Deactivated' } },
            },
        },
        '/admin/theatres': {
            post: {
                tags: ['Admin'],
                summary: 'Create a theatre, screens and seat layout',
                security: [{ bearerAuth: [] }],
                responses: { '201': { description: 'Created' } },
            },
        },
        '/admin/shows': {
            post: {
                tags: ['Admin'],
                summary: 'Create a show and its show seats',
                security: [{ bearerAuth: [] }],
                responses: { '201': { description: 'Created' } },
            },
        },
        '/admin/shows/{id}': {
            put: {
                tags: ['Admin'],
                summary: 'Update show prices/time/status',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Updated' } },
            },
        },
        '/admin/bookings': {
            get: {
                tags: ['Admin'],
                summary: 'All bookings with filters',
                security: [{ bearerAuth: [] }],
                responses: { '200': { description: 'Bookings' } },
            },
        },
    },
};
//# sourceMappingURL=openapi.js.map