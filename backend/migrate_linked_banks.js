import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './src/models/User.js';
import LinkedBank from './src/models/LinkedBank.js';
import { connectDB } from './src/config/db.js';

dotenv.config();

const migrate = async () => {
    try {
        await connectDB();
        const users = await User.find({ "linked_accounts.0": { $exists: true } });
        console.log(`Found ${users.length} users with linked accounts.`);

        for (const user of users) {
            for (const acc of user.linked_accounts) {
                // Check if already in LinkedBank
                const exists = await LinkedBank.findOne({ userId: user._id, account_number: acc.account_number });
                if (!exists) {
                    await LinkedBank.create({
                        userId: user._id,
                        bank_name: acc.bank_name,
                        account_number: acc.account_number,
                        ifsc_code: acc.ifsc_code,
                        account_holder_name: acc.account_holder_name,
                        bank_id: acc.bank_id,
                        auth_token: acc.auth_token,
                        device_info: acc.device_info,
                        linked_at: acc.linked_at
                    });
                    console.log(`Migrated account ${acc.account_number} for user ${user.full_name}`);
                }
            }
        }
        console.log("Migration complete.");
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

migrate();
