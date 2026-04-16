import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/securepay_db';

const dumpData = async () => {
    try {
        await mongoose.connect(mongoURI);
        const db = mongoose.connection.db;

        const checkCollection = async (name) => {
            const col = db.collection(name);
            const doc = await col.findOne();
            console.log(`--- ${name} ---`);
            if (doc) {
                console.log(Object.keys(doc));
                console.log(JSON.stringify(doc, null, 2));
            } else {
                console.log('No documents found');
            }
        };

        await checkCollection('transactions');
        await checkCollection('activitylogs');
        await checkCollection('linkedbanks');
        await checkCollection('sessions');

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

dumpData();
