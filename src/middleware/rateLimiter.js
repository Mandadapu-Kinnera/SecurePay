import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

export const authRateLimiter = rateLimit({
    windowMs: 5 * 60 * 1000, 
    max: 1000, 
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => ipKeyGenerator(req),
    message: { success: false, error: 'Too many authentication attempts. Please try again in 5 minutes.' }
});

export const globalRateLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 10000, 
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(req),
    message: { success: false, error: 'Request throttled. Please wait a moment.' }
});
