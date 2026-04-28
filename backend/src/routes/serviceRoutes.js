import express from 'express';
import { createService, getServiceById, getServices } from '../controllers/serviceController.js';
import { adminOnly, protectUser } from '../middleware/authMiddleware.js';
import { upload } from '../middleware/uploadMiddleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();

router.get('/', asyncHandler(getServices));
router.get('/:id', asyncHandler(getServiceById));
router.post('/', protectUser, adminOnly, upload.single('image'), asyncHandler(createService));

export default router;
