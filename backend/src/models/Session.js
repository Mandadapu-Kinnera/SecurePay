import mongoose from 'mongoose';

const sessionSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    refreshToken: { type: String, required: true },
    ipAddress: { type: String },
    deviceDetails: { type: String },
    deviceType: { type: String }, // e.g., Mobile, Desktop
    browser: { type: String },
    os: { type: String },
    location: { type: String },
    isActive: { type: Boolean, default: true },
    loginTime: { type: Date, default: Date.now },
    lastActive: { type: Date, default: Date.now }
}, { strict: false });

const Session = mongoose.models.Session || mongoose.model('Session', sessionSchema);
export default Session;
