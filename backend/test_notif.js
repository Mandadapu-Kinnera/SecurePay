import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Notification from './src/models/Notification.js';
import User from './src/models/User.js';

dotenv.config();

const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/securepay_db';

const testCreate = async () => {
    try {
        await mongoose.connect(mongoURI);
        const user = await User.findOne();
        if (!user) {
            console.log('No user found to link notification');
            process.exit(1);
        }
        const notif = await Notification.create({
            userId: user._id,
            severity: 'high',
            title: 'Test Notification',
            message: 'This is a test notification'
        });
        console.log('Created notification:', notif._id);
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

testCreate();
