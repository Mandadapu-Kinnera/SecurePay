import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
dotenv.config();

export const generateTokens = (user) => {
    // MongoDB uses _id
    const userId = user._id || user.id;
    
    const accessToken = jwt.sign(
        { userId: userId, email: user.email },
        process.env.JWT_ACCESS_SECRET,
        { expiresIn: process.env.JWT_ACCESS_EXPIRATION }
    );

    const refreshToken = jwt.sign(
        { userId: userId },
        process.env.JWT_REFRESH_SECRET,
        { expiresIn: process.env.JWT_REFRESH_EXPIRATION }
    );

    return { accessToken, refreshToken };
};

export const verifyAccessToken = (token) => {
    return jwt.verify(token, process.env.JWT_ACCESS_SECRET);
};

export const verifyRefreshToken = (token) => {
    return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
};

export const generateResetToken = (userId, email) => {
    return jwt.sign(
        { userId, email, type: 'reset' },
        process.env.JWT_RESET_SECRET || 'temp_reset_secret',
        { expiresIn: '10m' }
    );
};

export const verifyResetToken = (token) => {
    return jwt.verify(token, process.env.JWT_RESET_SECRET || 'temp_reset_secret');
};
