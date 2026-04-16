import express from 'express';
import { 
    getBanks, 
    verifyBankAccount, 
    verifyRecipient,
    verifyBankAccountRecipient,
    linkBankAccount, 
    setupTransactionPin, 
    changeTransactionPin,
    getBalance,
    sendMoney,
    getTransactions,
    getActivityLogs
} from '../controllers/bankController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public routes for bank listing
router.get('/list', getBanks);
router.get('/all', getBanks);
router.get('/', getBanks);

router.use(protect); // All other bank routes require authentication
router.post('/verify-recipient', verifyRecipient);
router.post('/verify-bank-recipient', verifyBankAccountRecipient);
router.post('/verify-account', verifyBankAccount);
router.post('/link-account', linkBankAccount);
router.post('/setup-pin', setupTransactionPin);
router.post('/change-pin', changeTransactionPin);
router.post('/balance', getBalance); // POST because it requires PIN
router.post('/transfer', sendMoney);
router.get('/history', getTransactions);
router.get('/activity', getActivityLogs);

export default router;
