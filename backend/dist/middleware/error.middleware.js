"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notFoundHandler = notFoundHandler;
exports.errorHandler = errorHandler;
const client_1 = require("@prisma/client");
const zod_1 = require("zod");
const env_1 = require("../config/env");
const apiResponse_1 = require("../utils/apiResponse");
function notFoundHandler(req, _res, next) {
    next(apiResponse_1.ApiError.notFound(`Route ${req.method} ${req.originalUrl} was not found.`, 'ROUTE_NOT_FOUND'));
}
function errorHandler(error, _req, res, _next) {
    let status = 500;
    let message = 'Something went wrong. Please try again.';
    let errorCode = 'INTERNAL_ERROR';
    let details;
    if (error instanceof apiResponse_1.ApiError) {
        status = error.status;
        message = error.message;
        errorCode = error.errorCode;
        details = error.details;
    }
    else if (error instanceof zod_1.ZodError) {
        status = 422;
        message = 'Validation failed';
        errorCode = 'VALIDATION_ERROR';
        details = error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
        }));
    }
    else if (error instanceof client_1.Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
            status = 409;
            message = 'A record with these details already exists.';
            errorCode = 'DUPLICATE_RECORD';
            details = error.meta?.target;
        }
        else if (error.code === 'P2025') {
            status = 404;
            message = 'The requested record was not found.';
            errorCode = 'NOT_FOUND';
        }
        else if (error.code === 'P2003') {
            status = 409;
            message = 'This record is still referenced by other data and cannot be removed.';
            errorCode = 'RECORD_IN_USE';
        }
        else {
            status = 400;
            message = 'The database rejected this request.';
            errorCode = 'DATABASE_REQUEST_FAILED';
        }
    }
    else if (error instanceof SyntaxError && 'body' in error) {
        status = 400;
        message = 'Malformed JSON body.';
        errorCode = 'INVALID_JSON';
    }
    if (status >= 500) {
        // Keep server logs useful but never leak internals to clients.
        // eslint-disable-next-line no-console
        console.error('[error]', error);
    }
    res.status(status).json({
        success: false,
        message,
        errorCode,
        ...(details !== undefined && !env_1.env.isProduction ? { details } : {}),
    });
}
//# sourceMappingURL=error.middleware.js.map