import { movieService } from '../services/movie.service';
import { asyncHandler, sendSuccess } from '../utils/apiResponse';

export const movieController = {
  list: asyncHandler(async (req, res) => {
    const result = await movieService.list(req.query as never);
    return sendSuccess(res, result.items, 'Movies retrieved successfully', 200, result.pagination);
  }),

  getById: asyncHandler(async (req, res) => {
    const movie = await movieService.getById(Number(req.params.id));
    return sendSuccess(res, movie, 'Movie retrieved successfully');
  }),

  nowShowing: asyncHandler(async (req, res) => {
    const query = req.query as unknown as { page: number; limit: number; cityId?: number };
    const result = await movieService.nowShowing(query.page, query.limit, query.cityId);
    return sendSuccess(
      res,
      result.items,
      'Now showing movies retrieved successfully',
      200,
      result.pagination,
    );
  }),

  comingSoon: asyncHandler(async (req, res) => {
    const query = req.query as unknown as { page: number; limit: number };
    const result = await movieService.comingSoon(query.page, query.limit);
    return sendSuccess(
      res,
      result.items,
      'Upcoming movies retrieved successfully',
      200,
      result.pagination,
    );
  }),

  search: asyncHandler(async (req, res) => {
    const query = req.query as unknown as { query: string; page: number; limit: number };
    const result = await movieService.search(query.query, query.page, query.limit);
    return sendSuccess(res, result.items, 'Search results retrieved successfully', 200, result.pagination);
  }),
};
