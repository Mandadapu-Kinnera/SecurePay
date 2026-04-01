import mongoose from 'mongoose';
import BankAccount from './src/models/BankAccount.js';
import dotenv from 'dotenv';
dotenv.config();

const checkAccounts = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        const accounts = await BankAccount.find({}, 'bank_name account_holder_name linked_phone_number');
        console.log('Dummy Bank Accounts:', JSON.stringify(accounts.slice(0, 10), null, 2));
    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
};

checkAccounts();
