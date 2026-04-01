import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Bank from './src/models/Bank.js';
import BankAccount from './src/models/BankAccount.js';
import User from './src/models/User.js';
import { connectDB } from './src/config/db.js';

dotenv.config();

const indianBanks = [
    // Public Sector Banks
    { name: "State Bank of India", daily_limit: 100000, ifsc_prefix: "SBIN" },
    { name: "Punjab National Bank", daily_limit: 50000, ifsc_prefix: "PUNB" },
    { name: "Bank of Baroda", daily_limit: 50000, ifsc_prefix: "BARB" },
    { name: "Bank of India", daily_limit: 50000, ifsc_prefix: "BKID" },
    { name: "Central Bank of India", daily_limit: 40000, ifsc_prefix: "CBIN" },
    { name: "Canara Bank", daily_limit: 50000, ifsc_prefix: "CNRB" },
    { name: "Indian Bank", daily_limit: 50000, ifsc_prefix: "IDIB" },
    { name: "Indian Overseas Bank", daily_limit: 50000, ifsc_prefix: "IOBA" },
    { name: "Union Bank of India", daily_limit: 50000, ifsc_prefix: "UBIN" },
    { name: "UCO Bank", daily_limit: 50000, ifsc_prefix: "UCBA" },
    { name: "Bank of Maharashtra", daily_limit: 50000, ifsc_prefix: "MAHB" },
    { name: "Punjab & Sind Bank", daily_limit: 50000, ifsc_prefix: "PSIB" },

    // Private Sector Banks
    { name: "HDFC Bank", daily_limit: 200000, ifsc_prefix: "HDFC" },
    { name: "ICICI Bank", daily_limit: 200000, ifsc_prefix: "ICIC" },
    { name: "Axis Bank", daily_limit: 150000, ifsc_prefix: "UTIB" },
    { name: "Kotak Mahindra Bank", daily_limit: 100000, ifsc_prefix: "KKBK" },
    { name: "IndusInd Bank", daily_limit: 100000, ifsc_prefix: "INDB" },
    { name: "Federal Bank", daily_limit: 100000, ifsc_prefix: "FDRL" },
    { name: "IDBI Bank", daily_limit: 100000, ifsc_prefix: "IBKL" },
    { name: "Yes Bank", daily_limit: 100000, ifsc_prefix: "YESB" },
    { name: "Bandhan Bank", daily_limit: 50000, ifsc_prefix: "BDBL" },
    { name: "IDFC First Bank", daily_limit: 100000, ifsc_prefix: "IDFB" },
    { name: "City Union Bank", daily_limit: 50000, ifsc_prefix: "CIUB" },
    { name: "Karur Vysya Bank", daily_limit: 50000, ifsc_prefix: "KVBL" },
    { name: "South Indian Bank", daily_limit: 50000, ifsc_prefix: "SIBL" },
    { name: "RBL Bank", daily_limit: 50000, ifsc_prefix: "RATN" },

    // Small Finance Banks
    { name: "AU Small Finance Bank", daily_limit: 50000, ifsc_prefix: "AUBL" },
    { name: "Ujjivan Small Finance Bank", daily_limit: 50000, ifsc_prefix: "UJVN" },
    { name: "ESAF Small Finance Bank", daily_limit: 50000, ifsc_prefix: "ESAF" },
    { name: "Suryoday Small Finance Bank", daily_limit: 50000, ifsc_prefix: "SURY" },
    { name: "Utkarsh Small Finance Bank", daily_limit: 50000, ifsc_prefix: "UTKS" },

    // Payments Banks
    { name: "Paytm Payments Bank", daily_limit: 25000, ifsc_prefix: "PYTM" },
    { name: "Airtel Payments Bank", daily_limit: 50000, ifsc_prefix: "AIRP" },
    { name: "India Post Payments Bank", daily_limit: 50000, ifsc_prefix: "IPPB" },
    { name: "Fino Payments Bank", daily_limit: 50000, ifsc_prefix: "FINO" },

    // Foreign Banks
    { name: "Citibank", daily_limit: 500000, ifsc_prefix: "CITI" },
    { name: "HSBC", daily_limit: 500000, ifsc_prefix: "HSBC" },
    { name: "Standard Chartered Bank", daily_limit: 500000, ifsc_prefix: "SCBL" },
    { name: "DBS Bank", daily_limit: 500000, ifsc_prefix: "DBSS" }
];

const fakeFullNames = [
    "Aarav Sharma", "Aditi Rao", "Amitabh Bachchan", "Ananya Panday", "Arjun Kapoor", 
    "Deepika Padukone", "Hrithik Roshan", "Ishaan Khatter", "Janhvi Kapoor", "Kartik Aaryan", 
    "Kiara Advani", "Pankaj Tripathi", "Priyanka Chopra", "Ranbir Kapoor", "Ranveer Singh", 
    "Sara Ali Khan", "Shah Rukh Khan", "Shraddha Kapoor", "Siddharth Malhotra", "Taapsee Pannu", 
    "Varun Dhawan", "Vidya Balan", "Ayushmann Khurrana", "Bhumi Pednekar", "Disha Patani", 
    "Jacqueline Fernandez", "Kriti Sanon", "Rajkummar Rao", "Sanya Malhotra", "Vicky Kaushal"
];

const balances = [50000, 200000, 300000, 500000];

const seedDB = async () => {
    try {
        await connectDB();

        // Clear existing Banks and BankAccounts
        await Bank.deleteMany({});
        await BankAccount.deleteMany({});

        // Insert Banks
        await Bank.insertMany(indianBanks);
        console.log("✅ Banks seeded");

        // Create 30 fake bank accounts
        const bankAccounts = [];
        for (let i = 0; i < 30; i++) {
            const bank = indianBanks[Math.floor(Math.random() * indianBanks.length)];
            const name = fakeFullNames[i % fakeFullNames.length];
            const accNum = Math.floor(1000000000 + Math.random() * 9000000000).toString();
            const ifsc = `${bank.ifsc_prefix}${Math.floor(1000000 + Math.random() * 9000000)}`;
            const balance = balances[Math.floor(Math.random() * balances.length)];

            bankAccounts.push({
                bank_name: bank.name,
                account_number: accNum,
                ifsc_code: ifsc,
                account_holder_name: name,
                balance: balance
            });
        }

        await BankAccount.insertMany(bankAccounts);
        console.log("✅ Bank Accounts seeded");

        process.exit();
    } catch (error) {
        console.error("❌ Seeding error:", error);
        process.exit(1);
    }
};

seedDB();
