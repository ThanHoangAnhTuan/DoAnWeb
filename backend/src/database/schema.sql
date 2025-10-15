-- Database Schema for Apple Store Vietnam
-- Run this file to create all necessary tables

-- Create categories table
CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create products table
CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  price DECIMAL(10, 2) NOT NULL CHECK (price >= 0),
  description TEXT NOT NULL,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  image_url VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index on category_id for faster queries
CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);

-- Insert default categories
INSERT INTO categories (name) VALUES
  ('iPhone'),
  ('iPad'),
  ('Mac'),
  ('Apple Watch'),
  ('AirPods'),
  ('Accessories')
ON CONFLICT (name) DO NOTHING;
