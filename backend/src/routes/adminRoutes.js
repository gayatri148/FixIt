import { Router } from 'express';
import * as adminController from '../controllers/adminController.js';
import { authenticateAdmin, authorizeRoles } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { uploadImages, validateUploadedImages } from '../middleware/upload.js';
import {
  addAdminNoteSchema,
  assignIssueSchema,
  bulkUpdateIssuesSchema,
  updateIssueStatusSchema,
  updatePrioritySchema,
} from '../validators/issueValidator.js';
import { USER_ROLES } from '../config/constants.js';

const router = Router();

router.use(
  authenticateAdmin,
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN, USER_ROLES.MODERATOR)
);

router.get('/overview', adminController.getDashboardOverview);
router.get('/analytics', adminController.getAnalytics);
router.get('/issues', adminController.listAdminIssues);
router.post('/issues/bulk', validate(bulkUpdateIssuesSchema), adminController.bulkUpdateIssues);
router.get('/issues/:id', adminController.getAdminIssue);
router.patch('/issues/:id/status', validate(updateIssueStatusSchema), adminController.updateIssueStatus);
router.patch('/issues/:id/assign', validate(assignIssueSchema), adminController.assignIssue);
router.patch('/issues/:id/priority', validate(updatePrioritySchema), adminController.overridePriority);
router.post('/issues/:id/notes', validate(addAdminNoteSchema), adminController.addAdminNote);
router.post(
  '/issues/:id/resolution-evidence',
  uploadImages.array('images', 5),
  validateUploadedImages,
  adminController.uploadResolutionEvidence
);

export default router;
