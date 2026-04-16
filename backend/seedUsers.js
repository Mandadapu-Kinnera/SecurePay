import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './src/models/User.js';
import Bank from './src/models/Bank.js';
import BankAccount from './src/models/BankAccount.js';
import { connectDB } from './src/config/db.js';
import { hashPassword } from './src/utils/security.js';
import { v4 as uuidv4 } from 'uuid';

dotenv.config();

const fakeFirstNames = ["Aarav", "Aditi", "Amit", "Ananya", "Arjun", "Deepika", "Hrithik", "Ishaan", "Janhvi", "Kartik", "Kiara", "Pankaj", "Priyanka", "Ranbir", "Ranveer", "Sara", "Shahrukh", "Shraddha", "Siddharth", "Taapsee", "Varun", "Vidya", "Ayushmann", "Bhumi", "Disha", "Jacqueline", "Kriti", "Rajkummar", "Sanya", "Vicky"];
const fakeLastNames = ["Sharma", "Rao", "Bachchan", "Panday", "Kapoor", "Padukone", "Roshan", "Khatter", "Aaryan", "Advani", "Tripathi", "Chopra", "Singh", "Khan", "Malhotra", "Pannu", "Dhawan", "Balan", "Khurrana", "Pednekar", "Patani", "Fernandez", "Sanon", "Rao", "Malhotra", "Kaushal"];

const seedUsers = async () => {
    try {
        await connectDB();

        // Optional: Clear existing non-admin users if you want a fresh start
        // await User.deleteMany({ role: 'user' });

        const banks = await Bank.find();
        const availableBankAccounts = await BankAccount.find({ is_linked: false });

        console.log(`Available Banks: ${banks.length}`);
        console.log(`Available Bank Accounts: ${availableBankAccounts.length}`);

        const usersCount = 30;
        const hashedPin = await hashPassword("123456"); // Default PIN for all fake users
        const hashedPassword = await hashPassword("Password@123");

        for (let i = 0; i < usersCount; i++) {
            const firstName = fakeFirstNames[i % fakeFirstNames.length];
            const lastName = fakeLastNames[i % fakeLastNames.length];
            const fullName = `${firstName} ${lastName}`;
            const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@example.com`;
            const phone = (9000000000 + i).toString();

            // Create user
            const user = await User.create({
                full_name: fullName,
                email,
                phone,
                password_hash: hashedPassword,
                is_verified: true,
                transaction_pin: hashedPin,
                role: 'user'
            });

            // Link a random bank account if available
            if (availableBankAccounts.length > 0) {
                const accountIndex = Math.floor(Math.random() * availableBankAccounts.length);
                const bankAccount = availableBankAccounts.splice(accountIndex, 1)[0];
                const bank = banks.find(b => b.bankName === bankAccount.bank_name);

                user.linked_accounts.push({
                    bank_name: bankAccount.bank_name,
                    account_number: bankAccount.account_number,
                    ifsc_code: bankAccount.ifsc_code,
                    account_holder_name: bankAccount.account_holder_name,
                    bank_id: bank?._id,
                    auth_token: uuidv4(),
                    device_info: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/122.0.0.0"
                });

                await user.save();
                
                // Mark bank account as linked in simulation
                bankAccount.is_linked = true;
                await bankAccount.save();
            }
        }

        console.log(`✅ Seeded ${usersCount} users with linked bank accounts.`);
        process.exit();
    } catch (error) {
        console.error("❌ Seeding error:", error);
        process.exit(1);
    }
};

seedUsers();
