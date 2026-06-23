/**
 * Email Service Test Script
 * Run this to verify email configuration before using in production
 */

import nodemailer from 'nodemailer';
import * as dotenv from 'dotenv';

dotenv.config();

async function testEmailService() {
  console.log('🧪 Testing Email Service Configuration...\n');
  
  const EMAIL_USER = process.env.EMAIL_USER;
  const EMAIL_PASSWORD = process.env.EMAIL_PASSWORD;
  
  if (!EMAIL_USER || !EMAIL_PASSWORD) {
    console.error('❌ ERROR: EMAIL_USER or EMAIL_PASSWORD not found in .env file');
    process.exit(1);
  }
  
  console.log(`📧 Email Account: ${EMAIL_USER}`);
  console.log(`🔐 Password Length: ${EMAIL_PASSWORD.length} characters`);
  console.log(`🔍 Password Type: ${EMAIL_PASSWORD.length === 16 && !EMAIL_PASSWORD.includes(' ') ? 'App Password ✅' : 'Regular Password (needs App Password!) ⚠️'}\n`);
  
  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
      user: EMAIL_USER,
      pass: EMAIL_PASSWORD,
    },
    tls: {
      rejectUnauthorized: false
    }
  });
  
  try {
    console.log('🔌 Verifying SMTP connection...');
    await transporter.verify();
    console.log('✅ SMTP Connection Successful!\n');
    
    console.log('📤 Sending test email...');
    const testEmail = await transporter.sendMail({
      from: `Vinty <${EMAIL_USER}>`,
      to: EMAIL_USER, // Send to yourself
      subject: '✅ Vinty Email Service Test',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: linear-gradient(135deg, #7514B6 0%, #9B4FD6 100%); border-radius: 16px;">
          <div style="background-color: #ffffff; padding: 30px; border-radius: 12px;">
            <h2 style="color: #7514B6; margin: 0 0 20px 0;">✅ Email Service Test Successful!</h2>
            <p style="color: #333;">Your Vinty backend email service is configured correctly.</p>
            <p style="color: #333;"><strong style="color: #7514B6;">Configuration:</strong></p>
            <ul style="color: #666;">
              <li>SMTP Host: smtp.gmail.com</li>
              <li>Port: 587 (STARTTLS)</li>
              <li>Email: ${EMAIL_USER}</li>
            </ul>
            <p style="color: #666; font-size: 14px;">Timestamp: ${new Date().toISOString()}</p>
            <hr style="border: none; border-top: 2px solid #FCC11A; margin: 20px 0;" />
            <p style="color: #7514B6; font-size: 12px; margin: 0;">Vinty Backend - Email Service Test</p>
          </div>
        </div>
      `,
    });
    
    console.log('✅ Test email sent successfully!');
    console.log(`📬 Message ID: ${testEmail.messageId}`);
    console.log(`\n🎉 Email service is working correctly!`);
    console.log(`📨 Check ${EMAIL_USER} inbox for test email.\n`);
    
  } catch (error: any) {
    console.error('\n❌ Email Service Test Failed!\n');
    
    if (error.code === 'EAUTH') {
      console.error('🚫 Authentication Error:');
      console.error('   The email/password combination is incorrect.\n');
      console.error('💡 Solution:');
      console.error('   1. Go to: https://myaccount.google.com/apppasswords');
      console.error('   2. Create App Password for "Mail"');
      console.error('   3. Update EMAIL_PASSWORD in .env with the 16-char code');
      console.error('   4. Remove all spaces from the App Password');
      console.error('   5. Restart PM2: pm2 restart coraffle-be\n');
    } else if (error.code === 'ENOTFOUND' || error.code === 'ECONNECTION') {
      console.error('🌐 Connection Error:');
      console.error('   Cannot connect to Gmail SMTP server.\n');
      console.error('💡 Solution:');
      console.error('   1. Check internet connection');
      console.error('   2. Verify firewall allows port 587');
      console.error('   3. Check if Gmail SMTP is blocked in your region\n');
    } else {
      console.error('Error Details:', error.message);
    }
    
    process.exit(1);
  }
}

// Run the test
testEmailService();
