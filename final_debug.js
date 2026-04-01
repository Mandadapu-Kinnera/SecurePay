import mongoose from 'mongoose';
import Bank from './src/models/Bank.js';
import BankAccount from './src/models/BankAccount.js';
import dotenv from 'dotenv';
dotenv.config();

const finalDebug = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        const banks = await Bank.find().limit(5);
        const accounts = await BankAccount.find().limit(5);
        
        console.log('--- BANKS (First 5) ---');
        banks.forEach(b => console.log(`ID: ${b._id}, bankName: "${b.bankName}", bankCode: "${b.bankCode}"`));
        
        console.log('\n--- ACCOUNTS (First 5) ---');
        accounts.forEach(a => console.log(`ID: ${a._id}, bank_name: "${a.bank_name}", acc: "${a.account_number}", phone: "${a.linked_phone_number}"`));
    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
};

finalDebug();
