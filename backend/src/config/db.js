import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { seedBanksIfNeeded } from '../utils/seedData.js';
dotenv.config();

export const connectDB = async () => {
  if (mongoose.connection.readyState >= 1) {
    console.log('📡 Already connected to MongoDB, reusing existing connection.');
    return;
  }

  try {
    const uri = process.env.MONGO_URI;
    if (!uri) throw new Error('MONGO_URI is not defined in environment variables.');

    console.log('⏳ Connecting to MongoDB...');
    const conn = await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
    });

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    
    // Seed banks if database is empty or needs update
    await seedBanksIfNeeded();

    // Connection lifecycle logging for intermittent failure detection
    mongoose.connection.on('error', (err) => {
        console.error('❌ [FATAL] MongoDB Connection Error Detected:', err);
    });

    mongoose.connection.on('disconnected', () => {
        console.warn('⚠️ [WARN] MongoDB Disconnected. System may be unstable. Attempting auto-reconnect...');
    });

    mongoose.connection.on('reconnected', () => {
        console.log('🔄 [INFO] MongoDB Reconnected successfully.');
    });

    mongoose.connection.on('connected', () => {
        console.log('📡 [INFO] MongoDB connection established.');
    });

  } catch (error) {
    console.error('❌ [CRITICAL] MongoDB INITIAL Connection Error:', error.message);
    process.exit(1);
  }
};

