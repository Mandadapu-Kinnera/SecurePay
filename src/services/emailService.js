import dotenv from 'dotenv';
dotenv.config();

export const sendOTPEmail = async (email, otp) => {
  try {
    // MOCK OTP SENDER FUNCTION FOR DEVELOPMENT
    // Since SMTP credentials might be missing or we are in development mode:
    console.log('----------------------------------------------------');
    console.log(`[DEVELOPMENT MODE - MOCK EMAIL SENDER]`);
    console.log(`To: ${email}`);
    console.log(`OTP for user verification: ${otp}`);
    console.log('----------------------------------------------------');
    
    // Simulate slight delay for real-world feeling
    await new Promise(resolve => setTimeout(resolve, 500));
    
  } catch (error) {
    console.error('Error logging OTP:', error);
    throw new Error('Failed to mock verification email.');
  }
};
