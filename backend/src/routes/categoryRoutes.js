import { Router } from 'express';
import * as categoryController from '../controllers/categoryController.js';
import { authenticateAdmin, authorizeRoles } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  addSubcategorySchema,
  createCategorySchema,
  updateCategorySchema,
} from '../validators/categoryValidator.js';
import { USER_ROLES } from '../config/constants.js';

const router = Router();

router.get('/', categoryController.getCategories);
router.get('/stats', authenticateAdmin, categoryController.getCategoriesWithStats);
router.post(
  '/',
  authenticateAdmin,
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN),
  validate(createCategorySchema),
  categoryController.createCategory
);
router.patch(
  '/:id',
  authenticateAdmin,
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN),
  validate(updateCategorySchema),
  categoryController.updateCategory
);
router.post(
  '/:id/subcategories',
  authenticateAdmin,
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN),
  validate(addSubcategorySchema),
  categoryController.addSubcategory
);

export default router;
