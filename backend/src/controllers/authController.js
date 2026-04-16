import mongoose from 'mongoose';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import jwt from 'jsonwebtoken';
import ActivityLog from '../models/ActivityLog.js';
import Session from '../models/Session.js';
import bcrypt from 'bcrypt';
import { hashPassword, verifyPassword, generateOTP, hashOTP, verifyOTP } from '../utils/security.js';
import { sendOTPEmail } from '../services/emailService.js';
import { registerSchema, loginSchema, otpSchema } from '../utils/validation.js';
import { generateTokens, generateResetToken, verifyResetToken } from '../utils/jwtUtils.js';
import PasswordReset from '../models/PasswordReset.js';
import { UAParser } from 'ua-parser-js';

export const register = async (req, res, next) => {
    try {
        const { error } = registerSchema.validate(req.body);
        if (error) return res.status(400).json({ error: error.details[0].message });

        const { full_name, email, phone, password } = req.body;
        
        // Mongoose query
        const existingUser = await User.findOne({ $or: [{ email }, { phone }] });
        if (existingUser) return res.status(400).json({ error: 'User already exists.' });

        const plainOTP = generateOTP();
        const password_hash = await hashPassword(password);
        
        await User.create({
            full_name, email, phone, password_hash,
            password_history: [password_hash],
            otp_code: hashOTP(plainOTP),
            otp_expiry: new Date(Date.now() + 5 * 60 * 1000) // 5 minutes
        });

        // Log OTP to terminal for development
        await sendOTPEmail(email, plainOTP);
        
        res.status(201).json({ message: 'OTP generated successfully. Check terminal for code.', email });
    } catch (err) { next(err); }
};

export const verifyOTPCode = async (req, res, next) => {
    try {
        const { email, otp } = req.body;
        const user = await User.findOne({ email });
        
        if (!user) return res.status(404).json({ error: 'User not found.' });
        if (user.is_verified) return res.status(400).json({ error: 'Account already verified.' });
        
        if (new Date() > user.otp_expiry) {
            return res.status(400).json({ error: 'OTP expired.' });
        }
        
        if (!verifyOTP(otp, user.otp_code)) {
            console.log(`[DEBUG] OTP Verification failed for user: ${user._id}`);
            await ActivityLog.create({
                userId: user._id,
                action: 'OTP_VERIFICATION',
                status: 'failed',
                details: 'Invalid OTP entered during account verification.'
            });
            await Notification.create({
                userId: user._id,
                severity: 'high',
                title: 'Security Alert: Invalid OTP',
                message: 'An incorrect OTP was entered during an authentication attempt.'
            });
            return res.status(400).json({ error: 'Invalid OTP code.' });
        }
        
        user.is_verified = true;
        user.otp_code = undefined; // Remove in Mongoose
        user.otp_expiry = undefined;
        await user.save();
        
        await ActivityLog.create({
            userId: user._id,
            action: 'OTP_VERIFICATION',
            status: 'success',
            details: 'Account successfully verified via OTP.'
        });

        res.status(200).json({ message: 'Account verified successfully. You can now login.' });
    } catch (err) { next(err); }
};

export const login = async (req, res, next) => {
    try {
        let { identifier, password } = req.body;
        
        // Trim inputs to handle accidental whitespace
        identifier = identifier?.trim();
        password = password?.trim();

        console.log(`[DEBUG] Login attempt for identifier: "${identifier}"`);
        
        // Find user by email or phone
        const user = await User.findOne({ 
            $or: [
                { email: identifier }, 
                { phone: identifier }
            ] 
        });
        
        if (!user) {
            console.log(`[DEBUG] No user found with identifier: "${identifier}"`);
            return res.status(401).json({ error: 'User not found.' });
        }

        console.log(`[DEBUG] User found: ${user.email} (Verified: ${user.is_verified})`);

        if (user.account_locked_until && new Date() < user.account_locked_until) {
            console.log(`[DEBUG] Account locked until: ${user.account_locked_until}`);
            return res.status(403).json({ error: 'Account locked due to multiple failed attempts. Try again later.' });
        }

        const isMatch = await verifyPassword(password, user.password_hash);
        console.log(`[DEBUG] Password match result: ${isMatch}`);

        const ipAddress = req.ip || req.headers['x-forwarded-for'];
        const deviceDetails = req.headers['user-agent'];

        if (!isMatch) {
            user.failed_login_attempts += 1;
            if (user.failed_login_attempts >= 5) {
                user.account_locked_until = new Date(Date.now() + 15 * 60 * 1000); // 15 mins lock
                user.failed_login_attempts = 0;
            }
            await user.save();
            
            console.log(`[DEBUG] Login failed for user: ${user._id}`);
            await ActivityLog.create({
                userId: user._id,
                action: 'LOGIN',
                status: 'failed',
                ipAddress,
                deviceDetails,
                details: `Failed attempt #${user.failed_login_attempts}`
            });

            await Notification.create({
                userId: user._id,
                severity: 'high',
                title: 'Security Alert: Failed Login',
                message: `An incorrect password was entered for your account. Attempt #${user.failed_login_attempts}`
            });
            
            return res.status(401).json({ error: 'Incorrect password.' });
        }

        if (!user.is_verified) {
            return res.status(403).json({ error: 'Account not verified. Please verify your OTP first.' });
        }

        // Fraud Detection: Check for unusual login IP
        const lastSession = await Session.findOne({ userId: user._id }).sort({ loginTime: -1 });
        if (lastSession && lastSession.ipAddress !== ipAddress) {
            await ActivityLog.create({
                userId: user._id,
                action: 'UNUSUAL_LOGIN',
                status: 'warning',
                ipAddress,
                deviceDetails,
                details: `Login detected from a new IP address: ${ipAddress}`
            });
        }

        user.failed_login_attempts = 0;
        user.last_login = new Date();
        await user.save();

        const { accessToken, refreshToken } = generateTokens(user);
        
        // Device Fingerprinting
        const parser = new UAParser(deviceDetails);
        const uaResults = parser.getResult();
        
        await Session.create({
            userId: user._id,
            refreshToken,
            ipAddress,
            deviceDetails,
            deviceType: uaResults.device.type || 'Desktop',
            browser: uaResults.browser.name,
            os: uaResults.os.name,
            isActive: true
        });

        // Set refresh token in HTTP-only cookie
        res.cookie('refreshToken', refreshToken, { 
            httpOnly: true, 
            secure: process.env.NODE_ENV === 'production', 
            sameSite: 'Strict' 
        });

        await ActivityLog.create({
            userId: user._id,
            action: 'LOGIN',
            status: 'success',
            ipAddress,
            deviceDetails,
            details: `LOGIN: User logged in at ${new Date().toLocaleString()} from device ${uaResults.device.type || 'Desktop'} using ${uaResults.os.name || 'Unknown OS'}`
        });

        await ActivityLog.create({
            userId: user._id,
            action: 'SESSION_START',
            status: 'success',
            ipAddress,
            deviceDetails,
            details: `SESSION START: New active session established on ${uaResults.os.name} (${uaResults.browser.name})`
        });

        res.status(200).json({ 
            message: 'Login successful',
            accessToken, 
            user: { _id: user._id, name: user.full_name, email: user.email, phone: user.phone } 
        });
    } catch (err) { next(err); }
};

export const refreshToken = async (req, res, next) => {
    try {
        const refreshToken = req.cookies.refreshToken;
        if (!refreshToken) return res.status(401).json({ error: 'Refresh token missing.' });

        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
        const session = await Session.findOne({ userId: decoded.userId, refreshToken, isActive: true });
        
        if (!session) return res.status(401).json({ error: 'Invalid or expired session.' });

        const user = await User.findById(decoded.userId);
        if (!user) return res.status(401).json({ error: 'User not found.' });

        const tokens = generateTokens(user);
        
        // Update session with new refresh token
        session.refreshToken = tokens.refreshToken;
        session.lastActive = new Date();
        await session.save();

        res.cookie('refreshToken', tokens.refreshToken, { 
            httpOnly: true, 
            secure: process.env.NODE_ENV === 'production', 
            sameSite: 'Strict' 
        });

        res.status(200).json({ accessToken: tokens.accessToken });
    } catch (err) {
        return res.status(401).json({ error: 'Token invalid or expired.' });
    }
};

export const logout = async (req, res, next) => {
    const refreshToken = req.cookies.refreshToken;
    if (refreshToken) {
        await Session.findOneAndUpdate({ refreshToken }, { isActive: false });
    }
    res.clearCookie('refreshToken');
    res.status(200).json({ message: 'Logged out successfully' });
};

export const changePassword = async (req, res, next) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const user = await User.findById(req.user.userId);
        
        if (!user) return res.status(404).json({ error: 'User not found.' });

        const isMatch = await verifyPassword(currentPassword, user.password_hash);
        if (!isMatch) return res.status(400).json({ error: 'Incorrect current password.' });

        // Password history check (last 3)
        const PEPPER = process.env.PEPPER_KEY;
        for (const hash of user.password_history) {
            if (await bcrypt.compare(newPassword + PEPPER, hash)) {
                return res.status(400).json({ error: 'New password cannot be one of your last 3 passwords.' });
            }
        }

        const newHash = await hashPassword(newPassword);
        user.password_hash = newHash;
        user.password_history = [newHash, ...user.password_history].slice(0, 3);
        await user.save();

        await ActivityLog.create({
            userId: user._id,
            action: 'PASSWORD_CHANGE',
            status: 'success'
        });

        res.status(200).json({ message: 'Password updated successfully.' });
    } catch (err) { next(err); }
};

export const forgotPassword = async (req, res, next) => {
    try {
        const { email } = req.body;
        if (!email) return res.status(400).json({ error: 'Email is required.' });

        const user = await User.findOne({ email });
        if (!user) {
            // Security best practice: don't reveal if user exists, but the requirement says 
            // "verify that the email exists in the users database".
            return res.status(404).json({ error: 'User with this email does not exist.' });
        }

        const plainOTP = generateOTP();
        const otp_hash = hashOTP(plainOTP);
        const expires_at = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

        // Store reset OTP
        await PasswordReset.findOneAndUpdate(
            { email },
            { email, otp_hash, expires_at, verified: false },
            { upsert: true, new: true }
        );

        // Log security event (moderate alert)
        await Notification.create({
            userId: user._id,
            severity: 'medium',
            title: 'Password Reset Attempt',
            message: 'A password reset was requested for your account. If this was not you, please secure your account.'
        });

        await ActivityLog.create({
            userId: user._id,
            action: 'PASSWORD_RESET_REQUEST',
            status: 'success',
            ipAddress: req.ip,
            details: 'Password reset OTP generated and sent to email.'
        });

        await sendOTPEmail(email, plainOTP);
        
        res.status(200).json({ message: 'Reset OTP sent to your email.' });
    } catch (err) { next(err); }
};

export const verifyResetOTP = async (req, res, next) => {
    try {
        const { email, otp } = req.body;
        if (!email || !otp) return res.status(400).json({ error: 'Email and OTP are required.' });

        const resetReq = await PasswordReset.findOne({ email });
        if (!resetReq) return res.status(400).json({ error: 'No reset request found for this email.' });

        if (new Date() > resetReq.expires_at) {
            return res.status(400).json({ error: 'OTP has expired.' });
        }

        if (!verifyOTP(otp, resetReq.otp_hash)) {
            const user = await User.findOne({ email });
            if (user) {
                await ActivityLog.create({
                    userId: user._id,
                    action: 'PASSWORD_RESET_OTP_VERIFY',
                    status: 'failed',
                    ipAddress: req.ip,
                    details: 'Invalid reset OTP entered.'
                });
            }
            return res.status(400).json({ error: 'Invalid OTP.' });
        }

        resetReq.verified = true;
        await resetReq.save();

        const user = await User.findOne({ email });
        const resetToken = generateResetToken(user._id, email);

        await ActivityLog.create({
            userId: user._id,
            action: 'PASSWORD_RESET_OTP_VERIFY',
            status: 'success',
            ipAddress: req.ip,
            details: 'Reset OTP verified successfully. Reset token generated.'
        });

        res.status(200).json({ message: 'OTP verified successfully.', resetToken });
    } catch (err) { next(err); }
};

export const resetPassword = async (req, res, next) => {
    try {
        const { resetToken, newPassword } = req.body;
        if (!resetToken || !newPassword) return res.status(400).json({ error: 'Reset token and new password are required.' });

        let decoded;
        try {
            decoded = verifyResetToken(resetToken);
        } catch (err) {
            return res.status(401).json({ error: 'Invalid or expired reset token.' });
        }

        const resetReq = await PasswordReset.findOne({ email: decoded.email, verified: true });
        if (!resetReq) {
            return res.status(400).json({ error: 'Reset process not verified.' });
        }

        const user = await User.findById(decoded.userId);
        if (!user) return res.status(404).json({ error: 'User not found.' });

        // Password strength validation (simple check or use regex from validation.js)
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
        if (!passwordRegex.test(newPassword)) {
            return res.status(400).json({ error: 'Password must be at least 8 characters long and include uppercase, lowercase, number, and special character.' });
        }

        const newHash = await hashPassword(newPassword);
        user.password_hash = newHash;
        user.password_history = [newHash, ...user.password_history].slice(0, 3);
        await user.save();

        // Invalidate reset request
        await PasswordReset.deleteOne({ email: decoded.email });

        await ActivityLog.create({
            userId: user._id,
            action: 'PASSWORD_RESET_SUCCESS',
            status: 'success',
            ipAddress: req.ip,
            details: 'Password successfully reset using OTP flow.'
        });

        await Notification.create({
            userId: user._id,
            severity: 'medium',
            title: 'Password Reset Successful',
            message: 'Your password has been successfully reset. If this was not you, please contact support immediately.'
        });

        res.status(200).json({ message: 'Password reset successfully. You can now login.' });
    } catch (err) { next(err); }
};
