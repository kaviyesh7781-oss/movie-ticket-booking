import { Router } from 'express';
import { bookingController } from '../controllers/booking.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';
import { idParamSchema } from '../validators/movie.validator';
import {
  bookingListQuerySchema,
  cancelBookingSchema,
  createBookingSchema,
} from '../validators/booking.validator';

export const bookingRouter = Router();

bookingRouter.use(authenticate);

bookingRouter.post('/', validate({ body: createBookingSchema }), bookingController.create);
bookingRouter.get('/', validate({ query: bookingListQuerySchema }), bookingController.list);
bookingRouter.get('/:id', validate({ params: idParamSchema }), bookingController.getById);
bookingRouter.post(
  '/:id/cancel',
  validate({ params: idParamSchema, body: cancelBookingSchema }),
  bookingController.cancel,
);
bookingRouter.get('/:id/ticket', validate({ params: idParamSchema }), bookingController.ticket);
