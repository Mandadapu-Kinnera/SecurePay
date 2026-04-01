import mongoose from 'mongoose';
import Bank from './src/models/Bank.js';
import dotenv from 'dotenv';
dotenv.config();

const verifyBanks = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        const banks = await Bank.find({});
        console.log(`Verifying ${banks.length} banks...`);
        const invalid = banks.filter(b => !b.bankName);
        if (invalid.length > 0) {
            console.log(`Found ${invalid.length} banks without bankName!`);
            console.log('Sample invalid:', JSON.stringify(invalid[0], null, 2));
        } else {
            console.log('All banks have bankName.');
            console.log('Sample bankName:', banks[0].bankName);
        }
    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
};

verifyBanks();
