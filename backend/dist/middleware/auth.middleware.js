"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractBearerToken = extractBearerToken;
exports.authenticate = authenticate;
exports.optionalAuth = optionalAuth;
exports.requireAdmin = requireAdmin;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const database_1 = require("../config/database");
const env_1 = require("../config/env");
const apiResponse_1 = require("../utils/apiResponse");
function extractBearerToken(req) {
    const header = req.headers.authorization;
    if (!header)
        return null;
    const [scheme, token] = header.split(' ');
    if (!token || scheme.toLowerCase() !== 'bearer')
        return null;
    return token;
}
async function resolveUser(token) {
    let payload;
    try {
        payload = jsonwebtoken_1.default.verify(token, env_1.env.JWT_SECRET);
    }
    catch {
        throw apiResponse_1.ApiError.unauthorized('Your session has expired. Please sign in again.', 'AUTH_TOKEN_INVALID');
    }
    const user = await database_1.prisma.user.findUnique({
        where: { id: Number(payload.sub) },
        select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            role: true,
            tokenVersion: true,
            isActive: true,
        },
    });
    if (!user || !user.isActive) {
        throw apiResponse_1.ApiError.unauthorized('Account is not available.', 'AUTH_ACCOUNT_DISABLED');
    }
    if (user.tokenVersion !== payload.tokenVersion) {
        throw apiResponse_1.ApiError.unauthorized('Your session has expired. Please sign in again.', 'AUTH_TOKEN_REVOKED');
    }
    const { isActive: _isActive, ...safeUser } = user;
    return safeUser;
}
async function authenticate(req, _res, next) {
    try {
        const token = extractBearerToken(req);
        if (!token)
            throw apiResponse_1.ApiError.unauthorized();
        req.user = await resolveUser(token);
        next();
    }
    catch (error) {
        next(error);
    }
}
/** Populates req.user when a valid token is supplied, but never rejects. */
async function optionalAuth(req, _res, next) {
    try {
        const token = extractBearerToken(req);
        if (token)
            req.user = await resolveUser(token);
    }
    catch {
        // An invalid optional token is treated as anonymous.
    }
    next();
}
function requireAdmin(req, _res, next) {
    if (!req.user)
        return next(apiResponse_1.ApiError.unauthorized());
    if (req.user.role !== 'ADMIN') {
        return next(apiResponse_1.ApiError.forbidden('Administrator access is required.', 'ADMIN_ONLY'));
    }
    return next();
}
//# sourceMappingURL=auth.middleware.js.map