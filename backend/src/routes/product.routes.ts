
import { Router } from 'express';
import { getProducts, getProductById, createProduct, updateProduct, deleteProduct, getProductsByCategoryId } from '../controllers/product.controller';
import { validateCreateProduct, validateUpdateProduct, validateProductId, validateCategoryId } from '../middleware/validators/product.validator';

const router = Router();

router.get('/', getProducts);
router.get('/category/:categoryId', validateCategoryId, getProductsByCategoryId);
router.get('/:id', validateProductId, getProductById);
router.post('/', validateCreateProduct, createProduct);
router.put('/:id', validateUpdateProduct, updateProduct);
router.delete('/:id', validateProductId, deleteProduct);

export default router;
