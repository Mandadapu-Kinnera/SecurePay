import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const uri = "mongodb://127.0.0.1:27017/securepay_db";
console.log("Connecting to:", uri);

const check = async () => {
    try {
        await mongoose.connect(uri);
        console.log("Connected successfully!");
        const collections = await mongoose.connection.db.listCollections().toArray();
        console.log("Collections:", collections.map(c => c.name));
        
        const users = await mongoose.connection.db.collection('users').find({}).toArray();
        console.log("Users in DB:", users.map(u => ({ email: u.email, phone: u.phone, is_verified: u.is_verified })));
    } catch (err) {
        console.error("Error:", err);
    } finally {
        await mongoose.disconnect();
    }
};

check();
