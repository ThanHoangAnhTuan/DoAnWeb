import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Product, ProductResponse } from '../../models/product.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/products`;

  /**
   * Get all products with pagination
   * @param page - Page number (default: 1)
   * @param limit - Items per page (default: 10)
   */
  getProducts(page: number = 1, limit: number = 10): Observable<ProductResponse> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    return this.http.get<ProductResponse>(this.apiUrl, { params });
  }

  /**
   * Get a single product by ID
   * @param id - Product ID
   */
  getProductById(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.apiUrl}/${id}`);
  }

  /**
   * Get products by category ID with pagination
   * @param categoryId - Category ID
   * @param page - Page number (default: 1)
   * @param limit - Items per page (default: 10)
   */
  getProductsByCategoryId(categoryId: number, page: number = 1, limit: number = 10): Observable<ProductResponse> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    return this.http.get<ProductResponse>(`${this.apiUrl}/category/${categoryId}`, { params });
  }

  /**
   * Create a new product
   * @param product - Product data
   */
  createProduct(product: Product): Observable<Product> {
    return this.http.post<Product>(this.apiUrl, product);
  }

  /**
   * Update an existing product
   * @param id - Product ID
   * @param product - Partial product data to update
   */
  updateProduct(id: number, product: Partial<Product>): Observable<Product> {
    return this.http.put<Product>(`${this.apiUrl}/${id}`, product);
  }

  /**
   * Delete a product
   * @param id - Product ID
   */
  deleteProduct(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
