import { verifyAccessToken } from '../utils/jwtUtils.js';
import User from '../models/User.js';

export const protect = async (req, res, next) => {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
        console.log("❌ [AUTH] No token found in request headers.");
        return res.status(401).json({ error: 'Not authorized. Please login again.' });
    }

    try {
        const decoded = verifyAccessToken(token);
        console.log(`📡 [AUTH] Token verified for User ID: ${decoded.userId}`);
        
        req.user = await User.findById(decoded.userId).select('-password_hash -password_history -otp_code');
        
        if (!req.user) {
            console.log(`❌ [AUTH] User not found for ID: ${decoded.userId}`);
            return res.status(401).json({ error: 'User no longer exists.' });
        }
        
        next();
    } catch (error) {
        console.error("❌ [AUTH] JWT Verification Error:", error.message);
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ error: 'Token expired. Please login again.' });
        }
        return res.status(401).json({ error: 'Token invalid. Please login again.' });
    }
};
