import Bank from '../models/Bank.js';
import Notification from '../models/Notification.js';
import BankAccount from '../models/BankAccount.js';
import LinkedBank from '../models/LinkedBank.js';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import ActivityLog from '../models/ActivityLog.js';
import Session from '../models/Session.js';
import { hashPassword, verifyPassword } from '../utils/security.js';
import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

// Helper to mask phone numbers
const maskPhone = (phone) => {
    if (!phone) return null;
    if (phone.length < 10) return phone;
    return `${phone.slice(0, 7)}***`;
};

const findReceiverByMethod = async (body) => {
    const { method, receiver_phone, receiver_upi, receiver_bank_details } = body;
    if (method === 'phone' || receiver_phone) {
        return await User.findOne({ phone: receiver_phone });
    } else if (method === 'upi' || receiver_upi) {
        return await User.findOne({ upi_id: receiver_upi });
    } else if (method === 'bank' || receiver_bank_details) {
        const accountNumber = receiver_bank_details?.account_number || receiver_bank_details;
        return await User.findOne({ "linked_accounts.account_number": accountNumber });
    }
    return null;
};

export const verifyRecipient = async (req, res, next) => {
    try {
        const { target } = req.body; 
        const user = await User.findOne({ 
            $or: [
                { phone: target },
                { upi_id: target }
            ]
        }).select('full_name upi_id phone');

        if (!user) return res.status(404).json({ error: 'Recipient not found.' });

        await ActivityLog.create({
            userId: req.user._id,
            action: 'RECIPIENT_VERIFY',
            status: 'success',
            details: `Verified recipient ${user.full_name}`
        });

        res.status(200).json({ name: user.full_name });
    } catch (err) { next(err); }
};

export const verifyBankAccountRecipient = async (req, res, next) => {
    try {
        const { bank_name, ifsc_code, account_number } = req.body;
        const account = await BankAccount.findOne({
            bank_name: { $regex: new RegExp(`^${bank_name.trim()}$`, 'i') }, 
            ifsc_code: ifsc_code.trim().toUpperCase(),
            account_number: account_number.trim()
        });

        if (!account) return res.status(404).json({ error: 'Bank account not found.' });

        res.status(200).json({ name: account.account_holder_name });
    } catch (err) { next(err); }
};

export const getBanks = async (req, res, next) => {
    try {
        const banks = await Bank.find().sort({ bankName: 1 });
        res.status(200).json(banks);
    } catch (err) { next(err); }
};

export const verifyBankAccount = async (req, res, next) => {
    try {
        const { bank_name, account_number, ifsc_code } = req.body;
        const account = await BankAccount.findOne({ 
            bank_name: { $regex: new RegExp(`^${bank_name.trim()}$`, 'i') }, 
            account_number: account_number.trim(), 
            ifsc_code: ifsc_code.trim().toUpperCase()
        });

        if (!account) return res.status(404).json({ error: 'Bank account not found.' });
        if (account.linked_phone_number !== req.user.phone) return res.status(403).json({ error: "Phone number mismatch at bank." });

        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const hashedOtp = await hashPassword(otp);
        
        await User.findByIdAndUpdate(req.user._id, {
            otp_code: hashedOtp,
            otp_expiry: new Date(Date.now() + 10 * 60 * 1000)
        });

        console.log(`🚀 [OTP SIMULATION] PIN for ${req.user.phone}: ${otp}`);

        res.status(200).json({ 
            account_holder_name: account.account_holder_name,
            otp_sent: true 
        });
    } catch (err) { next(err); }
};

export const linkBankAccount = async (req, res, next) => {
    try {
        const { bank_name, account_number, ifsc_code, account_holder_name, otp } = req.body;
        const user = await User.findById(req.user._id);

        console.log(`📡 [DIAGNOSTIC] Linking Bank for User: ${user?._id} (${user?.phone})`);

        if (!user.otp_code || user.otp_expiry < new Date()) return res.status(400).json({ error: 'OTP expired.' });
        if (!(await verifyPassword(otp, user.otp_code))) {
            console.log(`❌ [DIAGNOSTIC] OTP Failure for user: ${user._id}`);
            await ActivityLog.create({
                userId: user._id, 
                action: 'BANK_LINK_OTP', 
                status: 'failed', 
                details: `Failed OTP attempt for linking ${bank_name} account.` 
            });
            return res.status(400).json({ error: 'Invalid OTP entered.' });
        }

        // Verify that this bank account actually belongs to this user via master records
        const masterAcc = await BankAccount.findOne({ account_number });
        if (!masterAcc) {
            console.log(`❌ [DIAGNOSTIC] Master bank account record NOT FOUND for account: ${account_number}`);
            return res.status(404).json({ error: 'System error: Master bank account record not found.' });
        }

        if (masterAcc.linked_phone_number !== user.phone) {
            console.log(`❌ [DIAGNOSTIC] Phone MISMATCH! User Phone: ${user.phone} vs Bank Phone: ${masterAcc.linked_phone_number}`);
            return res.status(403).json({ error: 'Phone number mismatch at bank. Cannot link account.' });
        }

        const bank = await Bank.findOne({ bankName: bank_name });
        const authToken = uuidv4();

        // 1. Update master record with userId association
        masterAcc.userId = user._id;
        masterAcc.is_linked = true;
        await masterAcc.save();

        // 2. Create or update the standalone LinkedBank record (Idempotent to avoid E11000)
        await LinkedBank.findOneAndUpdate(
            { userId: new mongoose.Types.ObjectId(user._id.toString()), account_number },
            { 
               userId: new mongoose.Types.ObjectId(user._id.toString()), 
               bank_name, 
               account_number, 
               ifsc_code, 
               account_holder_name, 
               bank_id: bank?._id ? new mongoose.Types.ObjectId(bank._id.toString()) : undefined, 
               auth_token: authToken
            },
            { upsert: true, new: true, setDefaultsOnInsert: true }
        );

        // 3. Update User model's (potentially stale) embedded list
        user.linked_accounts.push({
            bank_name, account_number, ifsc_code, account_holder_name, bank_id: bank?._id, auth_token: authToken
        });

        if (!user.upi_id) {
            user.upi_id = `${user.full_name.replace(/\s+/g, '').toLowerCase()}${Math.floor(1000 + Math.random() * 9000)}@securepay`;
        }

        user.otp_code = undefined;
        user.otp_expiry = undefined;
        await user.save();

        console.log(`✅ [DIAGNOSTIC] Success! Bank ${bank_name} linked to user ${user._id}`);

        await ActivityLog.create({
            userId: user._id,
            action: 'LINK_BANK_ACCOUNT',
            details: `Linked ${bank_name} account ending in ${account_number.slice(-4)}`
        });

        res.status(200).json({ message: 'Success', upiID: user.upi_id });
    } catch (err) { next(err); }
};

export const setupTransactionPin = async (req, res, next) => {
    try {
        const { pin } = req.body;
        const hashedPin = await hashPassword(pin);
        await User.findByIdAndUpdate(req.user._id, { transaction_pin: hashedPin });

        await ActivityLog.create({
            userId: req.user._id,
            action: 'SETUP_TRANSACTION_PIN',
            details: `Transaction PIN set successfully.`
        });

        res.status(200).json({ message: 'PIN set successfully.' });
    } catch (err) { next(err); }
};

export const changeTransactionPin = async (req, res, next) => {
    try {
        const { currentPin, newPin } = req.body;
        const user = await User.findById(req.user._id);
        if (!(await verifyPassword(currentPin, user.transaction_pin))) return res.status(400).json({ error: 'Incorrect PIN entered. Please try again.' });

        user.transaction_pin = await hashPassword(newPin);
        await user.save();

        res.status(200).json({ message: 'PIN updated.' });
    } catch (err) { next(err); }
};

export const getBalance = async (req, res, next) => {
    try {
        const { pin, account_number } = req.body;
        const user = await User.findById(req.user._id);
        if (!(await verifyPassword(pin, user.transaction_pin))) {
            console.log(`[DEBUG] Balance check PIN failed for user: ${req.user._id}`);
            await ActivityLog.create({ userId: req.user._id, action: 'WRONG_PIN', status: 'failed', details: 'Failed balance check.' });
            await Notification.create({
                userId: req.user._id,
                severity: 'high',
                title: 'Security Alert: Incorrect PIN',
                message: 'An incorrect transaction PIN was entered during a balance check.'
            });
            return res.status(400).json({ error: 'Incorrect PIN entered. Please try again.' });
        }

        const account = await BankAccount.findOne({ account_number });
        await ActivityLog.create({ userId: req.user._id, action: 'BALANCE_VIEWED', details: `Checked balance for ${account.bank_name}` });

        res.status(200).json({ balance: account.balance });
    } catch (err) { next(err); }
};

export const sendMoney = async (req, res, next) => {
    try {
        const { pin, sender_account, receiver_phone, receiver_upi, receiver_bank_details, amount, description, method } = req.body;
        const sender = await User.findById(req.user._id);
        if (!(await verifyPassword(pin, sender.transaction_pin))) {
            console.log(`[DEBUG] Transfer PIN failed for user: ${sender._id}`);
            await ActivityLog.create({ userId: sender._id, action: 'WRONG_PIN', status: 'failed', details: `Failed transfer attempt of ₹${amount}` });
            await Notification.create({
                userId: sender._id,
                severity: 'high',
                title: 'Security Alert: Incorrect PIN',
                message: `An incorrect transaction PIN was entered during a transfer attempt of ₹${amount}.`
            });
            return res.status(400).json({ error: 'Incorrect PIN entered. Please try again.' });
        }

        // Prevent duplicate transfers (Idempotency check)
        const recentTxn = await Transaction.findOne({
            sender_id: sender._id,
            amount,
            timestamp: { $gte: new Date(Date.now() - 30 * 1000) } // Last 30 seconds
        });
        
        if (recentTxn) {
            console.log(`[DEBUG] Duplicate transaction prevented for user: ${sender._id}`);
            return res.status(400).json({ error: 'A similar transaction was recently processed. Please wait 30 seconds.' });
        }

        const receiver = await findReceiverByMethod(req.body);
        if (!receiver) return res.status(404).json({ error: 'Receiver not found.' });

        const sAcc = await BankAccount.findOne({ account_number: sender_account });
        if (sAcc.balance < amount) return res.status(400).json({ error: 'Insufficient funds.' });

        const rAccInfo = receiver.linked_accounts[0];
        const rAcc = await BankAccount.findOne({ account_number: rAccInfo.account_number });

        // Determine transfer identifier based on method
        let transfer_identifier = '';
        if (method === 'phone' && receiver_phone) {
            transfer_identifier = receiver_phone;
        } else if (method === 'upi' && receiver_upi) {
            transfer_identifier = receiver_upi;
        } else if (method === 'bank' && receiver_bank_details) {
            transfer_identifier = `${receiver_bank_details.bank_name} ••••${receiver_bank_details.account_number.slice(-4)}`;
        }

        sAcc.balance -= amount;
        rAcc.balance += amount;
        await sAcc.save();
        await rAcc.save();

        const txnId = `TXN${uuidv4().toUpperCase().slice(0, 8)}`;
        
        // Idempotency check: Ensure this transaction ID was not already used
        const existingTxn = await Transaction.findOne({ transaction_id: txnId });
        if (existingTxn) {
            console.log(`[IDEMPOTENCY] Transaction ${txnId} already exists. Aborting duplicate creation.`);
            return res.status(200).json({ message: 'Success', transactionId: txnId });
        }

        // Get active session for additional details
        const activeSession = await Session.findOne({ userId: sender._id, isActive: true }).sort({ lastActive: -1 });
        const sessionId = activeSession ? activeSession._id.toString() : 'SESS' + Math.random().toString(36).substr(2, 8).toUpperCase();
        const deviceInfo = activeSession ? `${activeSession.os || ''} ${activeSession.browser || ''}`.trim() : (req.headers['user-agent'] || 'Unknown Device');
        const sessionActivity = activeSession ? `Status: Active, IP: ${activeSession.ipAddress || '127.0.0.1'}` : 'Direct API Activity';

        // Fix: Use a single unified 'transfer' record instead of two separate debit/credit entries
        await Transaction.create({
            sender_id: sender._id, 
            receiver_id: receiver._id, 
            sender_account, 
            receiver_account: rAcc.account_number,
            amount, 
            type: 'transfer', 
            method: method || 'other', 
            bank_involved: sAcc.bank_name, 
            transaction_id: txnId, 
            description: description || `Transfer to ${receiver.full_name}`,
            sender_name: sender.full_name, 
            receiver_name: receiver.full_name, 
            transfer_identifier,
            masked_sender_phone: maskPhone(sender.phone),
            session_id: sessionId, 
            device_info: deviceInfo, 
            session_activity: sessionActivity
        });

        await ActivityLog.create({ userId: sender._id, action: 'MONEY_SENT', details: `Sent ₹${amount} to ${receiver.full_name}` });
        await ActivityLog.create({ userId: receiver._id, action: 'MONEY_RECEIVED', details: `Received ₹${amount} from ${sender.full_name}` });

        res.status(200).json({ message: 'Success', transactionId: txnId });
    } catch (err) { next(err); }
};

export const getTransactions = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const userObjectId = new mongoose.Types.ObjectId(userId.toString());

        console.log(`📡 [DIAGNOSTIC] Fetching transactions for UserID: ${userId}`);
        
        // Match both roles
        const txns = await Transaction.find({
            $or: [
                { sender_id: userObjectId },
                { receiver_id: userObjectId }
            ]
        }).sort({ timestamp: -1 }).limit(100);

        // Collect all unique user IDs for name lookup
        const involvedUserIds = new Set();
        txns.forEach(t => {
            const sId = (t.sender_id || t.get('senderId'))?.toString();
            const rId = (t.receiver_id || t.get('receiverId'))?.toString();
            if (sId) involvedUserIds.add(sId);
            if (rId) involvedUserIds.add(rId);
        });

        // Fetch all involved users in a single query
        const users = await User.find({ _id: { $in: Array.from(involvedUserIds) } })
            .select('_id full_name name')
            .lean();

        const userMap = {};
        users.forEach(u => {
            userMap[u._id.toString()] = u.full_name || u.name || 'Unknown User';
        });

        const processed = txns.map(t => {
            const doc = t.toObject({ virtuals: true });
            const sId = (doc.sender_id || doc.senderId)?.toString();
            
            // Critical: If type is 'transfer', we dynamically determine if it's a debit or credit based on the viewing user
            const isSender = sId === userId.toString();
            
            return {
                ...doc,
                senderId: sId,
                receiverId: (doc.receiver_id || doc.receiverId)?.toString(),
                type: doc.type === 'transfer' ? (isSender ? 'debit' : 'credit') : doc.type,
                direction: isSender ? 'outgoing' : 'incoming',
                sender_name: userMap[sId] || doc.sender_name || 'N/A',
                receiver_name: userMap[doc.receiver_id?.toString()] || doc.receiver_name || 'N/A',
                details: doc.description || (isSender ? 'Money Sent' : 'Money Received'),
                timestamp: doc.timestamp || doc.created_at || new Date(),
                status: doc.status || 'success'
            };
        });

        res.status(200).json(processed);
    } catch (err) { next(err); }
};

export const getActivityLogs = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const logs = await ActivityLog.find({
            $or: [{ userId }, { user_id: userId }]
        }).sort({ timestamp: -1 }).limit(100);
        res.status(200).json(logs);
    } catch (err) { next(err); }
};
