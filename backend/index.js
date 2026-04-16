/**
 * SECUREPAY BACKEND ENTRY POINT
 * =============================
 * Refactored to operate from the backend/ directory.
 * This file initializes the server and establishes the critical MongoDB connection.
 */

// 1. Initial configuration (must be first)
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// 2. Setup directory names for ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 3. Load environment variables correctly from backend/.env
dotenv.config({ path: path.join(__dirname, '.env') });

// 4. Import dependencies
import mongoose from 'mongoose';
import app from './src/app.js';
import { seedBanksIfNeeded } from './src/utils/seedData.js';

// 5. Define port
const PORT = process.env.PORT || 5000;

// ==============================
// MONGODB CONNECTION
// ==============================
/**
 * ESTABLISHING DATABASE CONNECTION
 * ================================
 * The application will ONLY start if the database connection is successfully established.
 * Fix: Removed deprecated options useNewUrlParser and useUnifiedTopology.
 */
console.log('⏳ Connecting to MongoDB...');
mongoose.connect(process.env.MONGO_URI)
.then(async () => {
    console.log('✅ MongoDB connected successfully.');
    
    // Maintain database flow by ensuring necessary data is present
    try {
        await seedBanksIfNeeded();
    } catch (seedError) {
        console.warn('⚠️ [WARN] Seeding failed, but proceeding with app startup:', seedError.message);
    }

    // 6. Start Server only after DB success
    app.listen(PORT, () => {
        console.log(`🚀 Server running from backend/ on port ${PORT}`);
        console.log(`📡 API available at http://localhost:${PORT}/api/auth`);
    });
})
.catch((err) => {
    console.error('❌ [CRITICAL] MongoDB connection error:', err.message);
    // Exit if DB connection fails so deployment doesn’t run on broken DB
    process.exit(1);
});
