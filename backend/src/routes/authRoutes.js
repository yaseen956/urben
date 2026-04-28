import express from 'express';
import { login, me, register, updateProfile } from '../controllers/authController.js';
import { protectUser } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();

router.post('/register', asyncHandler(register));
router.post('/login', asyncHandler(login));
router.get('/me', protectUser, asyncHandler(me));
router.put('/profile', protectUser, asyncHandler(updateProfile));

export default router;
