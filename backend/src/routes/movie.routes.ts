import { Router } from 'express';
import { movieController } from '../controllers/movie.controller';
import { validate } from '../middleware/validation.middleware';
import {
  idParamSchema,
  movieListQuerySchema,
  movieSearchQuerySchema,
} from '../validators/movie.validator';

export const movieRouter = Router();

movieRouter.get('/', validate({ query: movieListQuerySchema }), movieController.list);
movieRouter.get(
  '/now-showing',
  validate({ query: movieListQuerySchema }),
  movieController.nowShowing,
);
movieRouter.get(
  '/coming-soon',
  validate({ query: movieListQuerySchema }),
  movieController.comingSoon,
);
movieRouter.get(
  '/search',
  validate({ query: movieSearchQuerySchema }),
  movieController.search,
);
movieRouter.get('/:id', validate({ params: idParamSchema }), movieController.getById);
