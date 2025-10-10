
import pool from '../config/db';
import { Category } from '../models/Category';

export const getCategories = async (page: number, limit: number) => {
  const offset = (page - 1) * limit;

  const [dataResult, countResult] = await Promise.all([
    pool.query('SELECT * FROM categories LIMIT $1 OFFSET $2', [limit, offset]),
    pool.query('SELECT COUNT(*) FROM categories'),
  ]);

  const total = parseInt(countResult.rows[0].count);
  const totalPages = Math.ceil(total / limit);

  return {
    data: dataResult.rows,
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  };
};

export const getCategoryById = async (id: string) => {
  const result = await pool.query('SELECT * FROM categories WHERE id = $1', [id]);
  return result.rows[0];
};

export const createCategory = async (category: Category) => {
  const { name } = category;
  const result = await pool.query(
    'INSERT INTO categories (name) VALUES ($1) RETURNING *',
    [name]
  );
  return result.rows[0];
};

export const updateCategory = async (id: string, category: Category) => {
  const { name } = category;
  const result = await pool.query(
    'UPDATE categories SET name = $1 WHERE id = $2 RETURNING *',
    [name, id]
  );
  return result.rows[0];
};

export const deleteCategory = async (id: string) => {
  const result = await pool.query('DELETE FROM categories WHERE id = $1', [id]);
  return result.rowCount;
};
