import { Router } from 'express';
import * as issueController from '../controllers/issueController.js';
import { validate } from '../middleware/validate.js';
import { uploadImages, validateUploadedImages } from '../middleware/upload.js';
import { issueSubmissionLimiter, voteLimiter } from '../middleware/rateLimiter.js';
import {
  createIssueSchema,
  duplicateCheckSchema,
  trackIssueSchema,
} from '../validators/issueValidator.js';

const router = Router();

router.get('/stats', issueController.getPublicStats);
router.get('/', issueController.listPublicIssues);
router.post('/check-duplicates', validate(duplicateCheckSchema), issueController.checkDuplicates);
router.post('/track', validate(trackIssueSchema), issueController.trackIssue);
router.post(
  '/',
  issueSubmissionLimiter,
  uploadImages.array('images', 5),
  validateUploadedImages,
  validate(createIssueSchema),
  issueController.createIssue
);
router.post('/:id/upvote', voteLimiter, issueController.upvoteIssue);
router.get('/:id', issueController.getPublicIssue);

export default router;
