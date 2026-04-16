import { login } from './src/controllers/authController.js';
import User from './src/models/User.js';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const test = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("Connected to DB");

        const req = {
            body: {
                identifier: 'mandadapukinnera@gmail.com',
                password: 'Password@123'
            },
            ip: '127.0.0.1',
            headers: {
                'user-agent': 'InternalTest'
            }
        };

        const res = {
            status: function(code) {
                console.log("Status Code:", code);
                return this;
            },
            json: function(data) {
                console.log("JSON Response:", JSON.stringify(data, null, 2));
                return this;
            },
            cookie: function(name, val, options) {
                console.log("Setting Cookie:", name);
                return this;
            }
        };

        const next = (err) => {
            if (err) console.error("Next Error:", err);
        };

        console.log("Running login logic...");
        await login(req, res, next);

    } catch (err) {
        console.error("Test Error:", err);
    } finally {
        await mongoose.disconnect();
    }
};

test();
