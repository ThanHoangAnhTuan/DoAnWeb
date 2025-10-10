
import { Request, Response } from 'express';
import * as categoryService from '../services/category.service';
import { getPagination } from '../utils/pagination';
import { jsonResponse } from '../utils/response';

export const getCategories = async (req: Request, res: Response) => {
  const { page, limit } = getPagination(req);

  try {
    const result = await categoryService.getCategories(page, limit);
    jsonResponse(res, 20000, result.data, result.pagination);
  } catch (error) {
    jsonResponse(res, 50000, null);
  }
};

export const getCategoryById = async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const category = await categoryService.getCategoryById(id);
    if (!category) {
      return jsonResponse(res, 40400, null);
    }
    jsonResponse(res, 20000, category);
  } catch (error) {
    jsonResponse(res, 50000, null);
  }
};

export const createCategory = async (req: Request, res: Response) => {
  try {
    const newCategory = await categoryService.createCategory(req.body);
    jsonResponse(res, 20100, newCategory);
  } catch (error) {
    jsonResponse(res, 50000, null);
  }
};

export const updateCategory = async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const updatedCategory = await categoryService.updateCategory(id, req.body);
    if (!updatedCategory) {
      return jsonResponse(res, 40400, null);
    }
    jsonResponse(res, 20000, updatedCategory);
  } catch (error) {
    jsonResponse(res, 50000, null);
  }
};

export const deleteCategory = async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const rowCount = await categoryService.deleteCategory(id);
    if (rowCount === 0) {
      return jsonResponse(res, 40400, null);
    }
    jsonResponse(res, 20400, null);
  } catch (error) {
    jsonResponse(res, 50000, null);
  }
};
