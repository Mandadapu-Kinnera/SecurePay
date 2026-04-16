import axios from 'axios';

const testApi = async () => {
    try {
        const res = await axios.get('http://localhost:5000/api/bank/list');
        console.log('Status:', res.status);
        console.log('Data Type:', typeof res.data);
        console.log('Is Array:', Array.isArray(res.data));
        console.log('Data Length:', res.data.length);
        if (Array.isArray(res.data) && res.data.length > 0) {
            console.log('First Item:', res.data[0]);
        }
    } catch (err) {
        console.error('Error:', err.message);
        if (err.response) {
            console.error('Response Data:', err.response.data);
        }
    }
};

testApi();
