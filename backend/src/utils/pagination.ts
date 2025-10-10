
import { Request } from 'express';

export const getPagination = (req: Request) => {
  let page = parseInt(req.query.page as string);
  let limit = parseInt(req.query.limit as string);

  if (isNaN(page) || page < 1) {
    page = 1;
  }

  if (isNaN(limit) || limit < 1 || limit > 100) {
    limit = 10;
  }

  return { page, limit };
};
