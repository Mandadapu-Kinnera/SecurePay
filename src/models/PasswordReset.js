import mongoose from 'mongoose';

const passwordResetSchema = new mongoose.Schema({
    email: { type: String, required: true },
    otp_hash: { type: String, required: true },
    expires_at: { type: Date, required: true },
    verified: { type: Boolean, default: false },
    created_at: { type: Date, default: Date.now }
});

// Automatically remove expired reset requests
passwordResetSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });

const PasswordReset = mongoose.models.PasswordReset || mongoose.model('PasswordReset', passwordResetSchema);
export default PasswordReset;
