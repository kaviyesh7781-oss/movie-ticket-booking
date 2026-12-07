import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import type { User } from '@prisma/client';
import { prisma } from '../config/database';
import { env } from '../config/env';
import { ApiError } from '../utils/apiResponse';

const BCRYPT_ROUNDS = 12;

export function userDto(user: User) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function signAccessToken(user: User): string {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      tokenVersion: user.tokenVersion,
      jti: crypto.randomUUID(),
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] },
  );
}

export const authService = {
  async register(input: { name: string; email: string; phone: string; password: string }) {
    const existing = await prisma.user.findUnique({ where: { email: input.email } });
    if (existing) {
      throw ApiError.conflict('An account with this email already exists.', 'EMAIL_ALREADY_REGISTERED');
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        phone: input.phone,
        passwordHash,
      },
    });

    return { user: userDto(user), accessToken: signAccessToken(user) };
  },

  async login(input: { email: string; password: string }) {
    const user = await prisma.user.findUnique({ where: { email: input.email } });
    const passwordOk = user ? await bcrypt.compare(input.password, user.passwordHash) : false;

    if (!user || !passwordOk || !user.isActive) {
      throw ApiError.unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    return { user: userDto(user), accessToken: signAccessToken(user) };
  },

  async logout(userId: number) {
    await prisma.user.update({
      where: { id: userId },
      data: { tokenVersion: { increment: 1 } },
    });
    return { message: 'Signed out successfully.' };
  },

  async profile(userId: number) {
    const user = await prisma.user.findUnique({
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
    if (!user) throw ApiError.notFound('User not found.', 'USER_NOT_FOUND');
    return {
      ...user,
      bookingCount: user._count.bookings,
      _count: undefined,
    };
  },

  async updateProfile(userId: number, input: { name?: string; phone?: string }) {
    const user = await prisma.user.update({
      where: { id: userId },
      data: input,
    });
    return userDto(user);
  },

  async changePassword(userId: number, currentPassword: string, newPassword: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw ApiError.notFound('User not found.', 'USER_NOT_FOUND');

    const ok = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!ok) throw ApiError.badRequest('Current password is incorrect.', 'INVALID_CURRENT_PASSWORD');

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash, tokenVersion: { increment: 1 } },
    });
    return { message: 'Password updated. Please sign in again.' };
  },
};
