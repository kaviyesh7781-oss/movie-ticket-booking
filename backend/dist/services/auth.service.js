"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authService = void 0;
exports.userDto = userDto;
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const node_crypto_1 = __importDefault(require("node:crypto"));
const database_1 = require("../config/database");
const env_1 = require("../config/env");
const apiResponse_1 = require("../utils/apiResponse");
const BCRYPT_ROUNDS = 12;
function userDto(user) {
    return {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        createdAt: user.createdAt,
    };
}
function signAccessToken(user) {
    return jsonwebtoken_1.default.sign({
        sub: user.id,
        role: user.role,
        tokenVersion: user.tokenVersion,
        jti: node_crypto_1.default.randomUUID(),
    }, env_1.env.JWT_SECRET, { expiresIn: env_1.env.JWT_EXPIRES_IN });
}
exports.authService = {
    async register(input) {
        const existing = await database_1.prisma.user.findUnique({ where: { email: input.email } });
        if (existing) {
            throw apiResponse_1.ApiError.conflict('An account with this email already exists.', 'EMAIL_ALREADY_REGISTERED');
        }
        const passwordHash = await bcrypt_1.default.hash(input.password, BCRYPT_ROUNDS);
        const user = await database_1.prisma.user.create({
            data: {
                name: input.name,
                email: input.email,
                phone: input.phone,
                passwordHash,
            },
        });
        return { user: userDto(user), accessToken: signAccessToken(user) };
    },
    async login(input) {
        const user = await database_1.prisma.user.findUnique({ where: { email: input.email } });
        const passwordOk = user ? await bcrypt_1.default.compare(input.password, user.passwordHash) : false;
        if (!user || !passwordOk || !user.isActive) {
            throw apiResponse_1.ApiError.unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
        }
        return { user: userDto(user), accessToken: signAccessToken(user) };
    },
    async logout(userId) {
        await database_1.prisma.user.update({
            where: { id: userId },
            data: { tokenVersion: { increment: 1 } },
        });
        return { message: 'Signed out successfully.' };
    },
    async profile(userId) {
        const user = await database_1.prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                role: true,
                createdAt: true,
                _count: { select: { bookings: true } },
            },
        });
        if (!user)
            throw apiResponse_1.ApiError.notFound('User not found.', 'USER_NOT_FOUND');
        return {
            ...user,
            bookingCount: user._count.bookings,
            _count: undefined,
        };
    },
    async updateProfile(userId, input) {
        const user = await database_1.prisma.user.update({
            where: { id: userId },
            data: input,
        });
        return userDto(user);
    },
    async changePassword(userId, currentPassword, newPassword) {
        const user = await database_1.prisma.user.findUnique({ where: { id: userId } });
        if (!user)
            throw apiResponse_1.ApiError.notFound('User not found.', 'USER_NOT_FOUND');
        const ok = await bcrypt_1.default.compare(currentPassword, user.passwordHash);
        if (!ok)
            throw apiResponse_1.ApiError.badRequest('Current password is incorrect.', 'INVALID_CURRENT_PASSWORD');
        const passwordHash = await bcrypt_1.default.hash(newPassword, BCRYPT_ROUNDS);
        await database_1.prisma.user.update({
            where: { id: userId },
            data: { passwordHash, tokenVersion: { increment: 1 } },
        });
        return { message: 'Password updated. Please sign in again.' };
    },
};
//# sourceMappingURL=auth.service.js.map