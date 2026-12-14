import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { authenticateAdmin, authorizeRoles } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { createAdminSchema, loginSchema } from '../validators/authValidator.js';
import { USER_ROLES } from '../config/constants.js';

const router = Router();

router.post('/login', authLimiter, validate(loginSchema), authController.login);
router.post('/logout', authController.logout);
router.get('/me', authenticateAdmin, authController.getMe);
router.post(
  '/register-admin',
  authenticateAdmin,
  authorizeRoles(USER_ROLES.SUPER_ADMIN),
  validate(createAdminSchema),
  authController.registerAdmin
);

export default router;
