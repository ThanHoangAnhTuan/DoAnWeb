
import { Request } from 'express';
import { DEFAULT_PAGE, DEFAULT_LIMIT, MAX_LIMIT, MIN_LIMIT } from '../constants/pagination.constants';

export const getPagination = (req: Request) => {
  let page = parseInt(req.query.page as string);
  let limit = parseInt(req.query.limit as string);

  if (isNaN(page) || page < 1) {
    page = DEFAULT_PAGE;
  }

  if (isNaN(limit) || limit < MIN_LIMIT || limit > MAX_LIMIT) {
    limit = DEFAULT_LIMIT;
  }

  return { page, limit };
};
