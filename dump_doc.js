import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Transaction from './src/models/Transaction.js';
import ActivityLog from './src/models/ActivityLog.js';
import LinkedBank from './src/models/LinkedBank.js';

dotenv.config();

const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/securepay_db';

const dumpData = async () => {
    try {
        await mongoose.connect(mongoURI);
        
        console.log('--- One Transaction ---');
        console.log(await Transaction.findOne());

        console.log('--- One ActivityLog ---');
        console.log(await ActivityLog.findOne());

        console.log('--- One LinkedBank ---');
        console.log(await LinkedBank.findOne());

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

dumpData();
