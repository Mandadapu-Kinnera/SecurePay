import express from 'express';
import mongoose from 'mongoose';
import User from '../models/User.js';
import jwt from 'jsonwebtoken';
const router = express.Router();
import { register, verifyOTPCode, login, changePassword, refreshToken, logout, forgotPassword, verifyResetOTP, resetPassword } from '../controllers/authController.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';
import { protect } from '../middleware/authMiddleware.js';

router.post('/register', authRateLimiter, register);
router.post('/verify-otp', verifyOTPCode);
router.post('/login', authRateLimiter, login);
router.post('/refresh', refreshToken);
router.post('/logout', logout);
router.post('/change-password', protect, changePassword);

// Password Reset Flow
router.post('/forgot-password', forgotPassword);
router.post('/verify-reset-otp', verifyResetOTP);
router.post('/reset-password', resetPassword);

router.get('/me', protect, (req, res) => {
    res.status(200).json({ user: req.user });
});

export default router;
