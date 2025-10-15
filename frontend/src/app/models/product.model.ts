import { Pagination } from "./pagination.model";

export interface Product {
  id?: number;
  name: string;
  price: number;
  description: string;
  categoryId: number;
  stock: number;
  imageUrl?: string;
}

export interface ProductResponse {
  data: Product[];
  pagination: Pagination;
}

