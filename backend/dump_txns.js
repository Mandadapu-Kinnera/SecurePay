import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';

dotenv.config();

const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/securepay_db';

const dump = async () => {
    await mongoose.connect(mongoURI);
    const db = mongoose.connection.db;
    const items = await db.collection('transactions').find({}).toArray();
    fs.writeFileSync('transactions_dump.json', JSON.stringify(items, null, 2));
    process.exit(0);
};

dump();
