
import pool from '../config/db';
import { Product } from '../models/Product';

// Helper function to transform database fields to camelCase
const transformProduct = (dbProduct: any): Product => {
  if (!dbProduct) return dbProduct;

  const { category_id, image_url, price, ...rest } = dbProduct;
  return {
    ...rest,
    categoryId: category_id,
    imageUrl: image_url,
    price: parseFloat(price),
  };
};

export const getProducts = async (page: number, limit: number) => {
  const offset = (page - 1) * limit;

  const [dataResult, countResult] = await Promise.all([
    pool.query('SELECT * FROM products LIMIT $1 OFFSET $2', [limit, offset]),
    pool.query('SELECT COUNT(*) FROM products'),
  ]);

  const total = parseInt(countResult.rows[0].count);
  const totalPages = Math.ceil(total / limit);

  return {
    data: dataResult.rows.map(transformProduct),
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  };
};

export const getProductById = async (id: string) => {
  const result = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
  return transformProduct(result.rows[0]);
};

export const createProduct = async (product: Product) => {
  const { name, price, description, categoryId, stock, imageUrl } = product;

  // Validate that category exists
  const categoryCheck = await pool.query('SELECT id FROM categories WHERE id = $1', [categoryId]);
  if (categoryCheck.rows.length === 0) {
    throw new Error('Category not found');
  }

  const result = await pool.query(
    'INSERT INTO products (name, price, description, category_id, stock, image_url) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
    [name, price, description, categoryId, stock, imageUrl || null]
  );
  return transformProduct(result.rows[0]);
};

export const updateProduct = async (id: string, product: Partial<Product>) => {
  // Validate category exists if categoryId is being updated
  if (product.categoryId) {
    const categoryCheck = await pool.query('SELECT id FROM categories WHERE id = $1', [product.categoryId]);
    if (categoryCheck.rows.length === 0) {
      throw new Error('Category not found');
    }
  }

  // Whitelist of allowed fields to prevent SQL injection
  const allowedFields: { [key: string]: string } = {
    name: 'name',
    price: 'price',
    description: 'description',
    categoryId: 'category_id',
    stock: 'stock',
    imageUrl: 'image_url',
  };

  const updates: string[] = [];
  const values: any[] = [];
  let paramIndex = 1;

  // Only process whitelisted fields
  Object.keys(product).forEach((key) => {
    if (allowedFields[key]) {
      updates.push(`${allowedFields[key]} = $${paramIndex}`);
      values.push(product[key as keyof Product]);
      paramIndex++;
    }
  });

  if (updates.length === 0) {
    return getProductById(id);
  }

  const query = {
    text: `UPDATE products SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
    values: [...values, id],
  };

  const result = await pool.query(query);
  return transformProduct(result.rows[0]);
};

export const getProductsByCategoryId = async (categoryId: string, page: number, limit: number) => {
  const offset = (page - 1) * limit;

  const [dataResult, countResult] = await Promise.all([
    pool.query('SELECT * FROM products WHERE category_id = $1 LIMIT $2 OFFSET $3', [categoryId, limit, offset]),
    pool.query('SELECT COUNT(*) FROM products WHERE category_id = $1', [categoryId]),
  ]);

  const total = parseInt(countResult.rows[0].count);
  const totalPages = Math.ceil(total / limit);

  return {
    data: dataResult.rows.map(transformProduct),
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  };
};

export const deleteProduct = async (id: string) => {
  const result = await pool.query('DELETE FROM products WHERE id = $1', [id]);
  return result.rowCount;
};
