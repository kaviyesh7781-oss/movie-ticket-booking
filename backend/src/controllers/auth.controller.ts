import { authService } from '../services/auth.service';
import { asyncHandler, sendSuccess } from '../utils/apiResponse';

export const authController = {
  register: asyncHandler(async (req, res) => {
    const result = await authService.register(req.body);
    return sendSuccess(res, result, 'Account created successfully', 201);
  }),

  login: asyncHandler(async (req, res) => {
    const result = await authService.login(req.body);
    return sendSuccess(res, result, 'Logged in successfully');
  }),

  me: asyncHandler(async (req, res) => {
    const profile = await authService.profile(req.user!.id);
    return sendSuccess(res, profile, 'Profile retrieved successfully');
  }),

  logout: asyncHandler(async (req, res) => {
    const result = await authService.logout(req.user!.id);
    return sendSuccess(res, result, result.message);
  }),

  updateProfile: asyncHandler(async (req, res) => {
    const user = await authService.updateProfile(req.user!.id, req.body);
    return sendSuccess(res, user, 'Profile updated successfully');
  }),

  changePassword: asyncHandler(async (req, res) => {
    const result = await authService.changePassword(
      req.user!.id,
      req.body.currentPassword,
      req.body.newPassword,
    );
    return sendSuccess(res, result, result.message);
  }),
};
