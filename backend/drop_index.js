import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const dropIndex = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        const db = mongoose.connection.db;
        const collection = db.collection('banks');
        
        console.log('Checking indexes...');
        const indexes = await collection.indexes();
        console.log('Current indexes:', indexes);
        
        if (indexes.some(idx => idx.name === 'name_1')) {
            console.log('Dropping name_1 index...');
            await collection.dropIndex('name_1');
            console.log('Index dropped successfully.');
        } else {
            console.log('Index name_1 not found.');
        }
        
    } catch (err) {
        console.error('Error:', err);
    } finally {
        process.exit();
    }
};

dropIndex();
