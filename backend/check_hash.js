import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const PEPPER = process.env.PEPPER_KEY;

const check = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        const user = await mongoose.connection.db.collection('users').findOne({ email: 'aarav.sharma0@example.com' });
        
        console.log("User:", user.email);
        console.log("Stored Hash:", user.password_hash);
        
        const password = "Password@123";
        const peppered = password + PEPPER;
        
        const isMatch = await bcrypt.compare(peppered, user.password_hash);
        console.log(`Comparison (with pepper): ${isMatch}`);
        
        const isMatchNoPepper = await bcrypt.compare(password, user.password_hash);
        console.log(`Comparison (no pepper): ${isMatchNoPepper}`);

        // Try a different pepper? Maybe it was seeded with a default?
        // Or maybe SALT_ROUNDS? (SALT_ROUNDS shouldn't matter for comparison)

    } catch (err) {
        console.error(err);
    } finally {
        await mongoose.disconnect();
    }
};

check();
