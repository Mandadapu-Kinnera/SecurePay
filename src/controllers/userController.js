import User from '../models/User.js';
import Session from '../models/Session.js';
import ActivityLog from '../models/ActivityLog.js';
import LinkedBank from '../models/LinkedBank.js';
import Transaction from '../models/Transaction.js';
import BankAccount from '../models/BankAccount.js';
import mongoose from 'mongoose';

export const getProfile = async (req, res, next) => {
    try {
        const userId = req.user._id.toString();
        const userObjectId = new mongoose.Types.ObjectId(userId);
        
        console.log(`📡 [DIAGNOSTIC] Profile Request: Authenticated UserID=${userId}`);
        
        const user = await User.findById(userObjectId).select('-password_hash -password_history').lean();
        if (!user) return res.status(404).json({ error: 'User not found.' });

        // Phase 1: Check LinkedBank collection (The definitive source)
        let linkedBanks = await LinkedBank.find({ userId: userObjectId }).lean();
        console.log(`[DEBUG] Found ${linkedBanks.length} records in LinkedBank for ${userId}`);

        // Phase 2: If no bank linked but transactions exist, AUTO-REPAIR
        if (linkedBanks.length === 0) {
            console.log(`⚠️ [REPAIR] No LinkedBank records for user ${userId}, checking transactions...`);
            
            // Search ALL transactions for this user to treat any associated account as linked
            const txns = await Transaction.find({
                $or: [{ sender_id: userObjectId }, { receiver_id: userObjectId }]
            }).sort({ timestamp: -1 }).limit(20).lean();

            if (txns.length > 0) {
                const accountsToLink = new Set();
                txns.forEach(t => {
                    if (t.sender_id?.toString() === userId && t.sender_account) accountsToLink.add(t.sender_account);
                    if (t.receiver_id?.toString() === userId && t.receiver_account) accountsToLink.add(t.receiver_account);
                });

                for (const accNum of accountsToLink) {
                    const masterAcc = await BankAccount.findOne({ account_number: accNum }).lean();
                    if (masterAcc) {
                        console.log(`🎯 [REPAIR] Re-linking bank ${masterAcc.bank_name} for ${userId} based on transaction history.`);
                        // Using findOneAndUpdate with upsert to avoid any potential duplicate errors during repair
                        const repaired = await LinkedBank.findOneAndUpdate(
                            { userId: new mongoose.Types.ObjectId(userId), account_number: masterAcc.account_number },
                            {
                                userId: new mongoose.Types.ObjectId(userId),
                                bank_name: masterAcc.bank_name,
                                account_number: masterAcc.account_number,
                                ifsc_code: masterAcc.ifsc_code,
                                account_holder_name: masterAcc.account_holder_name,
                                linked_at: new Date()
                            },
                            { upsert: true, new: true, setDefaultsOnInsert: true }
                        ).lean();
                        linkedBanks.push(repaired);
                    }
                }
            }
        }

        // Final sanity check: compare User model embedded array vs LinkedBank collection
        const embeddedCount = user.linked_accounts?.length || 0;
        const collectionCount = linkedBanks.length;
        
        if (collectionCount > 0 && embeddedCount === 0) {
            console.log(`🔄 [SYNC] Syncing User embedded array with LinkedBank collection for ${userId}`);
            await User.findByIdAndUpdate(userObjectId, {
                $set: { linked_accounts: linkedBanks.map(lb => ({
                    bank_name: lb.bank_name,
                    account_number: lb.account_number,
                    ifsc_code: lb.ifsc_code,
                    account_holder_name: lb.account_holder_name
                }))}
            });
        }

        user.linked_accounts = linkedBanks;
        res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
        res.status(200).json(user);
    } catch (err) { 
        console.error(`❌ [ERROR] Profile retrieval failed for ${req.user?._id}:`, err);
        next(err); 
    }
};

export const getSessions = async (req, res, next) => {
    try {
        // Broad search for sessions
        const sessions = await Session.find({ 
            $or: [{ userId: req.user._id }, { user_id: req.user._id }],
            isActive: true 
        }).sort({ lastActive: -1 });
        res.status(200).json(sessions);
    } catch (err) { next(err); }
};

export const revokeSession = async (req, res, next) => {
    try {
        const { sessionId } = req.params;
        const session = await Session.findOneAndUpdate(
            { _id: sessionId, $or: [{ userId: req.user._id }, { user_id: req.user._id }] },
            { isActive: false },
            { new: true }
        );
        if (!session) return res.status(404).json({ error: 'Session not found.' });
        
        await ActivityLog.create({
            userId: req.user._id,
            action: 'SESSION_REVOKED',
            details: `Session on ${session.os || 'Unknown'} revoked.`
        });

        res.status(200).json({ message: 'Session revoked successfully.' });
    } catch (err) { next(err); }
};

export const getActivityLogs = async (req, res, next) => {
    try {
        const userObjectId = new mongoose.Types.ObjectId(req.user._id.toString());
        const logs = await ActivityLog.find({ 
            $or: [{ userId: userObjectId }, { user_id: userObjectId }] 
        }).sort({ timestamp: -1 }).limit(50);
        res.status(200).json(logs);
    } catch (err) { next(err); }
};
