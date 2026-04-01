import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './src/models/User.js';
import Transaction from './src/models/Transaction.js';
import ActivityLog from './src/models/ActivityLog.js';
import Session from './src/models/Session.js';
import BankAccount from './src/models/BankAccount.js';
import LinkedBank from './src/models/LinkedBank.js';

dotenv.config();

const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/securepay_db';

const checkDB = async () => {
    try {
        await mongoose.connect(mongoURI);
        console.log('Connected to MongoDB at', mongoURI);

        const collections = [
            { name: 'Users', model: User },
            { name: 'Transactions', model: Transaction },
            { name: 'ActivityLogs', model: ActivityLog },
            { name: 'Sessions', model: Session },
            { name: 'BankAccounts', model: BankAccount },
            { name: 'LinkedBanks', model: LinkedBank }
        ];

        for (const col of collections) {
            const count = await col.model.countDocuments();
            console.log(`${col.name}: ${count} documents`);
        }

        process.exit(0);
    } catch (err) {
        console.error('Error checking DB:', err);
        process.exit(1);
    }
};

checkDB();
