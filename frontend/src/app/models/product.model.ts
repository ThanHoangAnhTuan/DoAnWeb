import { Pagination } from "./pagination.model";

export interface Product {
  id?: number;
  name: string;
  price: number;
  description: string;
  categoryId: number;
  stock: number;
}

export interface ProductResponse {
  data: Product[];
  pagination: Pagination;
}

