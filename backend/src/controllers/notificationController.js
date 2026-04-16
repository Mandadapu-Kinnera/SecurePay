import Notification from '../models/Notification.js';

export const getNotifications = async (req, res, next) => {
    try {
        console.log(`[DEBUG] Fetching notifications for user: ${req.user._id}`);
        const notifications = await Notification.find({ userId: req.user._id })
            .sort({ timestamp: -1 })
            .limit(50);
        console.log(`[DEBUG] Found ${notifications.length} notifications`);
        res.status(200).json(notifications);
    } catch (err) { next(err); }
};

export const markAsRead = async (req, res, next) => {
    try {
        const { id } = req.params;
        await Notification.findOneAndUpdate(
            { _id: id, userId: req.user._id },
            { isRead: true }
        );
        res.status(200).json({ message: 'Marked as read' });
    } catch (err) { next(err); }
};

export const markAllAsRead = async (req, res, next) => {
    try {
        await Notification.updateMany(
            { userId: req.user._id, isRead: false },
            { isRead: true }
        );
        res.status(200).json({ message: 'All marked as read' });
    } catch (err) { next(err); }
};
