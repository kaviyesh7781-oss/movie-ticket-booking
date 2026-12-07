import { Router } from 'express';
import { showController } from '../controllers/show.controller';
import { seatController } from '../controllers/seat.controller';
import { optionalAuth, authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';
import { idParamSchema } from '../validators/movie.validator';
import { lockSeatsSchema, showIdSchema } from '../validators/booking.validator';
import { showListQuerySchema } from '../validators/show.validator';

export const showRouter = Router();

showRouter.get('/', validate({ query: showListQuerySchema }), showController.list);
showRouter.get(
  '/:showId/seats',
  validate({ params: showIdSchema }),
  optionalAuth,
  seatController.list,
);
showRouter.post(
  '/:showId/seats/lock',
  validate({ params: showIdSchema, body: lockSeatsSchema }),
  authenticate,
  seatController.lock,
);
showRouter.delete(
  '/:showId/seats/lock',
  validate({ params: showIdSchema }),
  authenticate,
  seatController.unlock,
);
showRouter.get('/:id', validate({ params: idParamSchema }), showController.getById);
