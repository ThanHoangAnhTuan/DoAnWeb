import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, from } from 'rxjs';
import { Product, ProductResponse } from '../../models/product.model';
import { environment } from '../../../environments/environment';
import { getSupabaseClient } from '../../config/supabase.config';

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly supabase = getSupabaseClient();
  private readonly apiUrl = `${environment.apiUrl}/products`;
  private readonly bucketName = 'products'; // Supabase storage bucket name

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

  /**
   * Upload product image to Supabase Storage
   * @param file - Image file to upload
   * @param productId - Optional product ID for file naming
   * @returns Observable with the filename of the uploaded image
   */
  uploadProductImage(file: File, productId?: number): Observable<string> {
    return from(
      (async () => {
        // Generate unique file name
        const timestamp = Date.now();
        const fileExt = file.name.split('.').pop();
        const fileName = productId
          ? `product-${productId}-${timestamp}.${fileExt}`
          : `product-${timestamp}.${fileExt}`;

        // Upload file to Supabase Storage
        const { data, error } = await this.supabase.storage
          .from(this.bucketName)
          .upload(fileName, file, {
            cacheControl: '3600',
            upsert: false
          });

        if (error) {
          throw new Error(`Failed to upload image: ${error.message}`);
        }

        // Return only the filename
        return fileName;
      })()
    );
  }

  /**
   * Get full public URL for a product image from its filename
   * @param fileName - Image filename stored in database
   * @returns Full public URL to the image
   */
  getImageUrl(fileName: string | null | undefined): string | null {
    if (!fileName) return null;

    const { data: { publicUrl } } = this.supabase.storage
      .from(this.bucketName)
      .getPublicUrl(fileName);

    return publicUrl;
  }

  /**
   * Delete product image from Supabase Storage
   * @param fileName - Image filename to delete
   * @returns Observable<boolean> indicating success
   */
  deleteProductImage(fileName: string): Observable<boolean> {
    return from(
      (async () => {
        try {
          if (!fileName) {
            throw new Error('Invalid filename');
          }

          const { error } = await this.supabase.storage
            .from(this.bucketName)
            .remove([fileName]);

          if (error) {
            console.error('Failed to delete image:', error);
            return false;
          }

          return true;
        } catch (error) {
          console.error('Error deleting image:', error);
          return false;
        }
      })()
    );
  }
}
