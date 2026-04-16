import express from 'express';
import mongoose from 'mongoose';
const router = express.Router();
import { getProfile, getSessions, revokeSession, getActivityLogs } from '../controllers/userController.js';
import { getNotifications, markAsRead, markAllAsRead } from '../controllers/notificationController.js';
import { protect } from '../middleware/authMiddleware.js';

router.use(protect); // Protect all user routes

router.get('/profile', getProfile);
router.get('/sessions', getSessions);
router.delete('/sessions/:sessionId', revokeSession);
router.get('/activity', getActivityLogs);

// Notifications
router.get('/notifications', getNotifications);
router.put('/notifications/:id/read', markAsRead);
router.put('/notifications/read-all', markAllAsRead);

export default router;
