import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
    full_name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String, required: true, unique: true },
    upi_id: { type: String, unique: true, sparse: true },
    password_hash: { type: String, required: true },
    password_history: [{ type: String }],
    otp_code: { type: String }, // Hashed OTP
    otp_expiry: { type: Date },
    is_verified: { type: Boolean, default: false },
    failed_login_attempts: { type: Number, default: 0 },
    account_locked_until: { type: Date },
    mfa_enabled: { type: Boolean, default: false },
    role: { type: String, default: 'user' },
    transaction_pin: { type: String }, // Hashed 6-digit PIN
    linked_accounts: [{
        bank_name: { type: String },
        account_number: { type: String },
        ifsc_code: { type: String },
        account_holder_name: { type: String },
        bank_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Bank' },
        linked_at: { type: Date, default: Date.now },
        auth_token: { type: String }, // Simulated auth token from bank
        device_info: { type: String }
    }],
    created_at: { type: Date, default: Date.now },
    last_login: { type: Date }
});

const User = mongoose.models.User || mongoose.model('User', userSchema);
export default User;
