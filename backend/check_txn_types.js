import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/securepay_db';

const checkTypes = async () => {
    await mongoose.connect(mongoURI);
    const db = mongoose.connection.db;
    const doc = await db.collection('transactions').findOne();
    if (doc) {
        console.log('sender_id type:', typeof doc.sender_id);
        console.log('sender_id constructor:', doc.sender_id.constructor.name);
        console.log('sender_id value:', doc.sender_id);
    }
    process.exit(0);
};

checkTypes();
