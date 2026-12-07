import { Router } from 'express';
import { userController } from '../controllers/user.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';
import { changePasswordSchema, updateProfileSchema } from '../validators/auth.validator';

export const userRouter = Router();

userRouter.use(authenticate);
userRouter.get('/me', userController.me);
userRouter.patch('/me', validate({ body: updateProfileSchema }), userController.updateMe);
userRouter.patch(
  '/me/password',
  validate({ body: changePasswordSchema }),
  userController.changePassword,
);
