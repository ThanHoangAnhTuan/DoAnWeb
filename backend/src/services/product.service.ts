
import pool from '../config/db';
import { Product } from '../models/Product';

export const getProducts = async (page: number, limit: number) => {
  const offset = (page - 1) * limit;
  const result = await pool.query('SELECT * FROM products LIMIT $1 OFFSET $2', [limit, offset]);
  return result.rows;
};

export const getProductById = async (id: string) => {
  const result = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
  return result.rows[0];
};

export const createProduct = async (product: Product) => {
  const { name, price, description, categoryId, stock } = product;
  const result = await pool.query(
    'INSERT INTO products (name, price, description, category_id, stock) VALUES ($1, $2, $3, $4, $5) RETURNING *',
    [name, price, description, categoryId, stock]
  );
  return result.rows[0];
};

export const updateProduct = async (id: string, product: Partial<Product>) => {
  const fields = Object.keys(product)
    .map((key, index) => `"${key}" = $${index + 1}`)
    .join(', ');
  const values = Object.values(product);

  if (fields.length === 0) {
    return getProductById(id);
  }

  const query = {
    text: `UPDATE products SET ${fields} WHERE id = $${values.length + 1} RETURNING *`,
    values: [...values, id],
  };

  const result = await pool.query(query);
  return result.rows[0];
};

export const getProductsByCategoryId = async (categoryId: string, page: number, limit: number) => {
  const offset = (page - 1) * limit;
  const result = await pool.query('SELECT * FROM products WHERE category_id = $1 LIMIT $2 OFFSET $3', [categoryId, limit, offset]);
  return result.rows;
};

export const deleteProduct = async (id: string) => {
  const result = await pool.query('DELETE FROM products WHERE id = $1', [id]);
  return result.rowCount;
};
