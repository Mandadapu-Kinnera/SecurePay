import mongoose from 'mongoose';
import Bank from './src/models/Bank.js';
import BankAccount from './src/models/BankAccount.js';
import dotenv from 'dotenv';
dotenv.config();

const debugDb = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        const bankCount = await Bank.countDocuments();
        const accountCount = await BankAccount.countDocuments();
        console.log('--- DATABASE STATUS ---');
        console.log(`Total Banks: ${bankCount}`);
        console.log(`Total Bank Accounts: ${accountCount}`);
        
        if (bankCount > 0) {
            const sampleBank = await Bank.findOne();
            console.log('\nSample Bank:', JSON.stringify(sampleBank, null, 2));
        } else {
            console.log('\n⚠️ Bank collection is EMPTY!');
        }
        
        if (accountCount > 0) {
            const sampleAcc = await BankAccount.findOne();
            console.log('\nSample Account:', JSON.stringify(sampleAcc, null, 2));
        } else {
            console.log('\n⚠️ BankAccount collection is EMPTY!');
        }
    } catch (err) {
        console.error('Database Error:', err);
    } finally {
        process.exit();
    }
};

debugDb();
