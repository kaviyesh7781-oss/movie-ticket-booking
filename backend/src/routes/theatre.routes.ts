import { Router } from 'express';
import { theatreController } from '../controllers/theatre.controller';
import { validate } from '../middleware/validation.middleware';
import { idParamSchema } from '../validators/movie.validator';
import { theatreListQuerySchema } from '../validators/show.validator';

export const cityRouter = Router();
cityRouter.get('/', theatreController.cities);

export const theatreRouter = Router();
theatreRouter.get('/', validate({ query: theatreListQuerySchema }), theatreController.list);
theatreRouter.get('/:id', validate({ params: idParamSchema }), theatreController.getById);
