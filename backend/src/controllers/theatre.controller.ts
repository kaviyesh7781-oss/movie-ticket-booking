import { cityService, theatreService } from '../services/theatre.service';
import { asyncHandler, sendSuccess } from '../utils/apiResponse';

export const theatreController = {
  cities: asyncHandler(async (_req, res) => {
    const cities = await cityService.list();
    return sendSuccess(res, cities, 'Cities retrieved successfully');
  }),

  list: asyncHandler(async (req, res) => {
    const theatres = await theatreService.list(req.query as never);
    return sendSuccess(res, theatres, 'Theatres retrieved successfully');
  }),

  getById: asyncHandler(async (req, res) => {
    const theatre = await theatreService.getById(Number(req.params.id));
    return sendSuccess(res, theatre, 'Theatre retrieved successfully');
  }),
};
