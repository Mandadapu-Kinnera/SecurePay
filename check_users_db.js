import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './src/models/User.js';
import { connectDB } from './src/config/db.js';

dotenv.config();

const checkUsers = async () => {
    try {
        await connectDB();
        const users = await User.find({}).limit(3);
        console.log('First 3 users:');
        users.forEach(u => {
            console.log(`Email: ${u.email}`);
            console.log(`Is Verified: ${u.is_verified}`);
            console.log(`Password Hash: ${u.password_hash?.substring(0, 20)}...`);
            console.log('---');
        });
        process.exit(0);
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
};

checkUsers();
