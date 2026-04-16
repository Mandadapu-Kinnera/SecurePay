import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Notification from './src/models/Notification.js';

dotenv.config();

const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/securepay_db';

const checkNotifications = async () => {
    try {
        await mongoose.connect(mongoURI);
        const count = await Notification.countDocuments();
        console.log('Total notifications:', count);
        const latest = await Notification.find().sort({ timestamp: -1 }).limit(5);
        console.log('Latest notifications:', JSON.stringify(latest, null, 2));
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

checkNotifications();
