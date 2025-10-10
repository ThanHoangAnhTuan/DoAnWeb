
import { Request, Response } from 'express';
import * as productService from '../services/product.service';
import { getPagination } from '../utils/pagination';
import { jsonResponse } from '../utils/response';

export const getProducts = async (req: Request, res: Response) => {
  const { page, limit } = getPagination(req);

  try {
    const result = await productService.getProducts(page, limit);
    jsonResponse(res, 20000, result.data, result.pagination);
  } catch (error) {
    jsonResponse(res, 50000, null);
  }
};

export const getProductById = async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const product = await productService.getProductById(id);
    if (!product) {
      return jsonResponse(res, 40400, null);
    }
    jsonResponse(res, 20000, product);
  } catch (error) {
    jsonResponse(res, 50000, null);
  }
};

export const createProduct = async (req: Request, res: Response) => {
  try {
    const newProduct = await productService.createProduct(req.body);
    jsonResponse(res, 20100, newProduct);
  } catch (error: any) {
    if (error.message === 'Category not found') {
      return jsonResponse(res, 40400, null);
    }
    jsonResponse(res, 50000, null);
  }
};

export const updateProduct = async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const updatedProduct = await productService.updateProduct(id, req.body);
    if (!updatedProduct) {
      return jsonResponse(res, 40400, null);
    }
    jsonResponse(res, 20000, updatedProduct);
  } catch (error: any) {
    if (error.message === 'Category not found') {
      return jsonResponse(res, 40400, null);
    }
    jsonResponse(res, 50000, null);
  }
};

export const getProductsByCategoryId = async (req: Request, res: Response) => {
  const { categoryId } = req.params;
  const { page, limit } = getPagination(req);

  try {
    const result = await productService.getProductsByCategoryId(categoryId, page, limit);
    jsonResponse(res, 20000, result.data, result.pagination);
  } catch (error) {
    jsonResponse(res, 50000, null);
  }
};

export const deleteProduct = async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const rowCount = await productService.deleteProduct(id);
    if (rowCount === 0) {
      return jsonResponse(res, 40400, null);
    }
    jsonResponse(res, 20400, null);
  } catch (error) {
    jsonResponse(res, 50000, null);
  }
};
