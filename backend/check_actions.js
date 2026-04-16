import mongoose from 'mongoose';
import dotenv from 'dotenv';
import ActivityLog from './src/models/ActivityLog.js';

dotenv.config();

const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/securepay_db';

const checkActions = async () => {
    try {
        await mongoose.connect(mongoURI);
        const actions = await ActivityLog.distinct('action');
        console.log('Unique Actions:', actions);
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

checkActions();
