import { showService } from '../services/show.service';
import { asyncHandler, sendSuccess } from '../utils/apiResponse';

export const showController = {
  list: asyncHandler(async (req, res) => {
    const shows = await showService.list(req.query as never);
    return sendSuccess(res, shows, 'Shows retrieved successfully');
  }),

  getById: asyncHandler(async (req, res) => {
    const show = await showService.getById(Number(req.params.id));
    return sendSuccess(res, show, 'Show retrieved successfully');
  }),
};
