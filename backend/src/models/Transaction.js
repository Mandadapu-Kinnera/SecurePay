import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema({
    // Support both snake_case and camelCase for legacy data
    sender_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', alias: 'senderId' },
    receiver_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', alias: 'receiverId' },
    sender_account: { type: String, alias: 'senderAccount' },
    receiver_account: { type: String, alias: 'receiverAccount' },
    
    amount: { type: Number, required: true },
    type: { type: String, enum: ['debit', 'credit', 'transfer'], default: 'transfer' },
    method: { type: String, enum: ['phone', 'upi', 'bank', 'other'], default: 'other' },
    category: { type: String, default: 'MONEY_TRANSFER' },
    bank_involved: { type: String },
    transaction_id: { type: String, unique: true, sparse: true, alias: 'transactionId' },
    status: { type: String, default: 'success' },
    auth_verified: { type: Boolean, default: true },
    timestamp: { type: Date, default: Date.now },
    description: { type: String },
    masked_sender_phone: { type: String },
    sender_name: { type: String },
    receiver_name: { type: String },
    session_id: { type: String },
    device_info: { type: String },
    session_activity: { type: String }
}, { 
    timestamps: false,
    strict: false // Allow fields not in schema for legacy records
});

// Virtuals to help frontend always see normalized names
transactionSchema.virtual('senderId').get(function() { return this.sender_id || this.get('senderId'); });
transactionSchema.virtual('receiverId').get(function() { return this.receiver_id || this.get('receiverId'); });

const Transaction = mongoose.models.Transaction || mongoose.model('Transaction', transactionSchema);
export default Transaction;
