import mongoose from 'mongoose';

const bankAccountSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Associate with a user ID once linked
    bank_name: { type: String, required: true },
    account_number: { type: String, required: true, unique: true },
    ifsc_code: { type: String, required: true },
    account_holder_name: { type: String, required: true },
    linked_phone_number: { type: String, required: true },
    balance: { type: Number, required: true, default: 0 },
    daily_transfer_limit: { type: Number, default: 50000 },
    created_at: { type: Date, default: Date.now },
    security_metadata: {
        last_otp_verified: { type: Date },
        is_high_risk: { type: Boolean, default: false },
        account_status: { type: String, default: 'active' }
    },
    is_linked: { type: Boolean, default: false }
});

const BankAccount = mongoose.models.BankAccount || mongoose.model('BankAccount', bankAccountSchema);
export default BankAccount;
