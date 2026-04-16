import axios from 'axios';

const testLogin = async () => {
    try {
        const response = await axios.post('http://localhost:5000/api/auth/login', {
            identifier: 'mandadapukinnera@gmail.com',
            password: 'Password@123'
        });
        console.log('Login Response:', response.data);
    } catch (error) {
        console.error('Login Error:', error.response?.data || error.message);
    }
};

testLogin();
