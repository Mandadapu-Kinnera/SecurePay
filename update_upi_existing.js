import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './src/models/User.js';
import LinkedBank from './src/models/LinkedBank.js';
import { connectDB } from './src/config/db.js';

dotenv.config();

const updateUpi = async () => {
    try {
        await connectDB();
        const users = await User.find({ upi_id: { $exists: false } });
        console.log(`Found ${users.length} users without UPI IDs.`);

        for (const user of users) {
             const linkedBanks = await LinkedBank.find({ userId: user._id });
             if (linkedBanks.length > 0) {
                const cleanName = user.full_name.replace(/\s+/g, '').toLowerCase();
                const randomCode = Math.floor(1000 + Math.random() * 9000);
                user.upi_id = `${cleanName}${randomCode}@securepay`;
                await user.save();
                console.log(`Assigned UPI ID ${user.upi_id} to user ${user.full_name}`);
             }
        }
        console.log("UPI update complete.");
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

updateUpi();
