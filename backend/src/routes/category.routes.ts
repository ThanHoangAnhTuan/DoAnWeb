
import { Router } from 'express';
import { getCategories, getCategoryById, createCategory, updateCategory, deleteCategory } from '../controllers/category.controller';
import { validateCreateCategory, validateUpdateCategory, validateCategoryId } from '../middleware/validators/category.validator';

const router = Router();

router.get('/', getCategories);
router.get('/:id', validateCategoryId, getCategoryById);
router.post('/', validateCreateCategory, createCategory);
router.put('/:id', validateUpdateCategory, updateCategory);
router.delete('/:id', validateCategoryId, deleteCategory);

export default router;
