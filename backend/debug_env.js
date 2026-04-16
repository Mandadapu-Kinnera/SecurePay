import dotenv from 'dotenv';
dotenv.config();
console.log('PEPPER:', process.env.PEPPER_KEY);
console.log('MONGO:', process.env.MONGO_URI);
