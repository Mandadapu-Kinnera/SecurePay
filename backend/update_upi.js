
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './src/models/User.js';

dotenv.config();

const updateUsers = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to MongoDB');

        const users = await User.find({ upi_id: { $exists: false } });
        console.log(`Found ${users.length} users without UPI ID`);

        for (const user of users) {
            const cleanName = user.full_name.replace(/\s+/g, '').toLowerCase();
            const randomCode = Math.floor(1000 + Math.random() * 9000);
            user.upi_id = `${cleanName}${randomCode}@securepay`;
            await user.save();
            console.log(`Updated user ${user.full_name} with UPI ID: ${user.upi_id}`);
        }

        console.log('Finished updating users');
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

updateUsers();
