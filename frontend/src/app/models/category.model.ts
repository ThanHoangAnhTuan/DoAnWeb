import { Pagination } from "./pagination.model";

export interface Category {
  id?: number;
  name: string;
}

export interface CategoryResponse {
  data: Category[];
  pagination: Pagination;
}
