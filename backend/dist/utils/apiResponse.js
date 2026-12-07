"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApiError = void 0;
exports.paginationMeta = paginationMeta;
exports.sendSuccess = sendSuccess;
exports.asyncHandler = asyncHandler;
function paginationMeta(page, limit, total) {
    return {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
    };
}
function sendSuccess(res, data, message = 'Request successful', status = 200, pagination) {
    return res.status(status).json({
        success: true,
        message,
        data,
        ...(pagination ? { pagination } : {}),
    });
}
class ApiError extends Error {
    status;
    errorCode;
    details;
    constructor(status, message, errorCode = 'REQUEST_FAILED', details) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.errorCode = errorCode;
        this.details = details;
    }
    static badRequest(message, code = 'BAD_REQUEST', details) {
        return new ApiError(400, message, code, details);
    }
    static unauthorized(message = 'Authentication required', code = 'UNAUTHORIZED') {
        return new ApiError(401, message, code);
    }
    static forbidden(message = 'You do not have access to this resource', code = 'FORBIDDEN') {
        return new ApiError(403, message, code);
    }
    static notFound(message = 'Resource not found', code = 'NOT_FOUND') {
        return new ApiError(404, message, code);
    }
    static conflict(message, code = 'CONFLICT', details) {
        return new ApiError(409, message, code, details);
    }
    static unprocessable(message = 'Validation failed', code = 'VALIDATION_ERROR', details) {
        return new ApiError(422, message, code, details);
    }
}
exports.ApiError = ApiError;
function asyncHandler(fn) {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
}
//# sourceMappingURL=apiResponse.js.map