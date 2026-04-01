import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['SECURITY_ALERT'], default: 'SECURITY_ALERT' },
    severity: { type: String, enum: ['high', 'medium', 'low'], default: 'high' },
    title: { type: String, required: true },
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false },
    timestamp: { type: Date, default: Date.now }
}, { strict: false });

const Notification = mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
export default Notification;
