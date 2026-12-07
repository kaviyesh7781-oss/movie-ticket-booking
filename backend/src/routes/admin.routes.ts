import { Router } from 'express';
import { adminController } from '../controllers/admin.controller';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';
import { idParamSchema, createMovieSchema, updateMovieSchema } from '../validators/movie.validator';
import {
  adminBookingQuerySchema,
  createShowSchema,
  createTheatreSchema,
  updateShowSchema,
} from '../validators/show.validator';

export const adminRouter = Router();

adminRouter.use(authenticate, requireAdmin);

adminRouter.post('/movies', validate({ body: createMovieSchema }), adminController.createMovie);
adminRouter.put(
  '/movies/:id',
  validate({ params: idParamSchema, body: updateMovieSchema }),
  adminController.updateMovie,
);
adminRouter.delete('/movies/:id', validate({ params: idParamSchema }), adminController.deleteMovie);

adminRouter.post('/theatres', validate({ body: createTheatreSchema }), adminController.createTheatre);

adminRouter.post('/shows', validate({ body: createShowSchema }), adminController.createShow);
adminRouter.put(
  '/shows/:id',
  validate({ params: idParamSchema, body: updateShowSchema }),
  adminController.updateShow,
);

adminRouter.get(
  '/bookings',
  validate({ query: adminBookingQuerySchema }),
  adminController.listBookings,
);
adminRouter.get('/bookings/:id', validate({ params: idParamSchema }), adminController.getBooking);

adminRouter.get('/dashboard', adminController.dashboard);
