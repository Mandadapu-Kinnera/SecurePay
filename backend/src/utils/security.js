import bcrypt from 'bcrypt';
import crypto from 'crypto';
import dotenv from 'dotenv';
dotenv.config();

const PEPPER = process.env.PEPPER_KEY;
const SALT_ROUNDS = parseInt(process.env.SALT_ROUNDS) || 12;

export const hashPassword = async (password) => {
    const pepperedPassword = password + PEPPER;
    return await bcrypt.hash(pepperedPassword, SALT_ROUNDS);
};

export const verifyPassword = async (password, hash) => {
    const pepperedPassword = password + PEPPER;
    return await bcrypt.compare(pepperedPassword, hash);
};

export const generateOTP = () => {
    return crypto.randomInt(100000, 999999).toString();
};

export const hashOTP = (otp) => {
    return crypto.createHash('sha256').update(otp).digest('hex');
};

export const verifyOTP = (otp, hashedOtp) => {
    const hash = crypto.createHash('sha256').update(otp).digest('hex');
    return hash === hashedOtp;
};
