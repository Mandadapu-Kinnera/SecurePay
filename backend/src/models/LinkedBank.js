import mongoose from 'mongoose';

const linkedBankSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    bank_name: { type: String, required: true },
    account_number: { type: String, required: true },
    ifsc_code: { type: String, required: true },
    account_holder_name: { type: String, required: true },
    bank_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Bank' },
    auth_token: { type: String },
    device_info: { type: String },
    linked_at: { type: Date, default: Date.now }
}, { strict: true });

// Ensure uniqueness of bank account per user
linkedBankSchema.index({ userId: 1, account_number: 1 }, { unique: true });

const LinkedBank = mongoose.models.LinkedBank || mongoose.model('LinkedBank', linkedBankSchema);
export default LinkedBank;
