import express from 'express';
import { connectDB } from './config/db.js';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { errorHandler } from './middleware/errorMiddleware.js';
import { globalRateLimiter } from './middleware/rateLimiter.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import bankRoutes from './routes/bankRoutes.js';

// Connect to MongoDB once early at app startup
connectDB();

const app = express();

// Trust proxy for correct rate limiting IP detection
app.set('trust proxy', 1);

app.use((req, res, next) => {
    console.log(`📡 [${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

app.use(helmet());
app.use(cors({
    origin: true,
    credentials: true
}));
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());
app.use(globalRateLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/bank', bankRoutes);
app.use('/api/banks', bankRoutes); // Added for convenience as requested
app.use(errorHandler);

export default app;
