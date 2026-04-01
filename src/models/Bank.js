import mongoose from 'mongoose';

const bankSchema = new mongoose.Schema({
    bankName: { type: String, required: true, unique: true },
    bankCode: { type: String, required: true },
    daily_limit: { type: Number, required: true }, 
    ifscPrefix: { type: String, required: true }
});

const Bank = mongoose.models.Bank || mongoose.model('Bank', bankSchema);
export default Bank;
