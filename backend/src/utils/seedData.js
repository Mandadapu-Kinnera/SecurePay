import Bank from '../models/Bank.js';
import BankAccount from '../models/BankAccount.js';

const indianBanks = [
    // Public Sector Banks
    { bankName: "State Bank of India", bankCode: "SBI", daily_limit: 100000, ifscPrefix: "SBIN" },
    { bankName: "Punjab National Bank", bankCode: "PNB", daily_limit: 50000, ifscPrefix: "PUNB" },
    { bankName: "Bank of Baroda", bankCode: "BOB", daily_limit: 50000, ifscPrefix: "BARB" },
    { bankName: "Bank of India", bankCode: "BOI", daily_limit: 50000, ifscPrefix: "BKID" },
    { bankName: "Central Bank of India", bankCode: "CBI", daily_limit: 40000, ifscPrefix: "CBIN" },
    { bankName: "Canara Bank", bankCode: "CNB", daily_limit: 50000, ifscPrefix: "CNRB" },
    { bankName: "Indian Bank", bankCode: "IBN", daily_limit: 50000, ifscPrefix: "IDIB" },
    { bankName: "Indian Overseas Bank", bankCode: "IOB", daily_limit: 50000, ifscPrefix: "IOBA" },
    { bankName: "Union Bank of India", bankCode: "UBI", daily_limit: 50000, ifscPrefix: "UBIN" },
    { bankName: "UCO Bank", bankCode: "UCO", daily_limit: 50000, ifscPrefix: "UCBA" },
    { bankName: "Bank of Maharashtra", bankCode: "BOM", daily_limit: 50000, ifscPrefix: "MAHB" },
    { bankName: "Punjab & Sind Bank", bankCode: "PSB", daily_limit: 50000, ifscPrefix: "PSIB" },

    // Private Sector Banks
    { bankName: "HDFC Bank", bankCode: "HDFC", daily_limit: 200000, ifscPrefix: "HDFC" },
    { bankName: "ICICI Bank", bankCode: "ICICI", daily_limit: 200000, ifscPrefix: "ICIC" },
    { bankName: "Axis Bank", bankCode: "AXIS", daily_limit: 150000, ifscPrefix: "UTIB" },
    { bankName: "Kotak Mahindra Bank", bankCode: "KOTAK", daily_limit: 100000, ifscPrefix: "KKBK" },
    { bankName: "IndusInd Bank", bankCode: "INDUS", daily_limit: 100000, ifscPrefix: "INDB" },
    { bankName: "Federal Bank", bankCode: "FED", daily_limit: 100000, ifscPrefix: "FDRL" },
    { bankName: "IDBI Bank", bankCode: "IDBI", daily_limit: 100000, ifscPrefix: "IBKL" },
    { bankName: "Yes Bank", bankCode: "YES", daily_limit: 100000, ifscPrefix: "YESB" },
    { bankName: "Bandhan Bank", bankCode: "BANDHAN", daily_limit: 50000, ifscPrefix: "BDBL" },
    { bankName: "IDFC First Bank", bankCode: "IDFC", daily_limit: 100000, ifscPrefix: "IDFB" },
    { bankName: "City Union Bank", bankCode: "CUB", daily_limit: 50000, ifscPrefix: "CIUB" },
    { bankName: "Karur Vysya Bank", bankCode: "KVB", daily_limit: 50000, ifscPrefix: "KVBL" },
    { bankName: "South Indian Bank", bankCode: "SIB", daily_limit: 50000, ifscPrefix: "SIBL" },
    { bankName: "RBL Bank", bankCode: "RBL", daily_limit: 50000, ifscPrefix: "RATN" },

    // Small Finance Banks
    { bankName: "AU Small Finance Bank", bankCode: "AU", daily_limit: 50000, ifscPrefix: "AUBL" },
    { bankName: "Ujjivan Small Finance Bank", bankCode: "UJJIVAN", daily_limit: 50000, ifscPrefix: "UJVN" },
    { bankName: "ESAF Small Finance Bank", bankCode: "ESAF", daily_limit: 50000, ifscPrefix: "ESAF" },
    { bankName: "Suryoday Small Finance Bank", bankCode: "SURYODAY", daily_limit: 50000, ifscPrefix: "SURY" },
    { bankName: "Utkarsh Small Finance Bank", bankCode: "UTKARSH", daily_limit: 50000, ifscPrefix: "UTKS" },

    // Payments Banks
    { bankName: "Paytm Payments Bank", bankCode: "PAYTM", daily_limit: 25000, ifscPrefix: "PYTM" },
    { bankName: "Airtel Payments Bank", bankCode: "AIRTEL", daily_limit: 50000, ifscPrefix: "AIRP" },
    { bankName: "India Post Payments Bank", bankCode: "IPPB", daily_limit: 50000, ifscPrefix: "IPPB" },
    { bankName: "Fino Payments Bank", bankCode: "FINO", daily_limit: 50000, ifscPrefix: "FINO" },

    // Foreign Banks
    { bankName: "Citibank", bankCode: "CITI", daily_limit: 500000, ifscPrefix: "CITI" },
    { bankName: "HSBC", bankCode: "HSBC", daily_limit: 500000, ifscPrefix: "HSBC" },
    { bankName: "Standard Chartered Bank", bankCode: "SCB", daily_limit: 500000, ifscPrefix: "SCBL" },
    { bankName: "DBS Bank", bankCode: "DBS", daily_limit: 500000, ifscPrefix: "DBSS" }
];

export const seedBanksIfNeeded = async () => {
    try {
        const bankCount = await Bank.countDocuments();
        // Force re-seed if schema mismatch or missing banks
        if (bankCount < indianBanks.length || !(await Bank.findOne({ bankName: { $exists: true } }))) {
            await Bank.deleteMany({});
            console.log("🌱 Seeding predefined banks with new schema (bankName, bankCode)...");
            await Bank.insertMany(indianBanks);
            console.log(`✅ Successfully seeded ${indianBanks.length} banks.`);
        }

        const accountCount = await BankAccount.countDocuments();
        // Force re-seed to ensure new fields (linked_phone_number) are present
        if (accountCount === 0 || !(await BankAccount.findOne({ linked_phone_number: "8639986181" }))) {
            await BankAccount.deleteMany({}); // Fresh start for dummy accounts
            console.log("🌱 Seeding dummy bank accounts with all required fields...");
            const dummyAccounts = [];
            const users = [
                { name: "Mandadapu Kinnera", phone: "8639986181" },
                { name: "John Parker", phone: "9000000000" },
                { name: "Aarav Sharma", phone: "9000000001" },
                { name: "Aditi Rao", phone: "9000000002" },
                { name: "Amit Kapoor", phone: "9000000003" }
            ];

            // Generate 30 accounts
            for (let i = 0; i < 30; i++) {
                const bank = indianBanks[i % indianBanks.length];
                const user = users[i % users.length];
                
                dummyAccounts.push({
                    bank_name: bank.bankName,
                    account_number: `1000${10000000 + i}`,
                    ifsc_code: `${bank.ifscPrefix}0123456`,
                    account_holder_name: user ? user.name : "Dummy Holder",
                    linked_phone_number: user ? user.phone : `9${Math.floor(100000000 + Math.random() * 900000000)}`,
                    balance: Math.floor(Math.random() * 100000) + 1000,
                    daily_transfer_limit: bank.daily_limit,
                    security_metadata: {
                        last_otp_verified: new Date(),
                        is_high_risk: false,
                        account_status: 'active'
                    },
                    is_linked: false
                });
            }

            await BankAccount.insertMany(dummyAccounts);
            console.log(`✅ Successfully seeded ${dummyAccounts.length} dummy bank accounts.`);
        }
    } catch (error) {
        console.error("❌ Error seeding data:", error);
    }
};
