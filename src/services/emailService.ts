import nodemailer from 'nodemailer';
import { Resend } from 'resend';

// Initialize Resend client
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

// Create transporter for sending emails (Gmail fallback)
const createTransporter = () => {
  // Try multiple SMTP configurations for Google Workspace
  // First try: Standard SMTP (port 587)
  if (process.env.USE_ALTERNATIVE_SMTP !== 'true') {
    return nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
      },
      tls: {
        rejectUnauthorized: false
      }
    });
  }
  
  // Alternative: Try SSL port 465 (if 587 fails)
  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true, // SSL
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD,
    },
    tls: {
      rejectUnauthorized: false
    }
  });
};

// Generate 6-digit OTP
export const generateOTP = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Helper function to send email with Resend (primary) and Gmail fallback
const sendEmailWithFallback = async (mailOptions: {
  from: string;
  to: string;
  subject: string;
  html: string;
}): Promise<{ success: boolean; provider: string; error?: string }> => {
  // Try Resend first (if configured)
  if (resend && process.env.RESEND_API_KEY) {
    try {
      console.log(`📧 Attempting to send email via Resend to ${mailOptions.to}...`);
      const result = await resend.emails.send({
        from: mailOptions.from,
        to: mailOptions.to,
        subject: mailOptions.subject,
        html: mailOptions.html,
      });
      console.log(`✅ Email sent successfully via Resend to ${mailOptions.to} (ID: ${result.data?.id})`);
      return { success: true, provider: 'Resend' };
    } catch (error: any) {
      console.error(`⚠️ Resend failed, trying Gmail fallback:`, error.message);
      // Fall through to Gmail
    }
  }

  // Gmail fallback with retry logic
  const maxRetries = 3;
  let lastError: any;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`📧 Attempting to send email via Gmail (attempt ${attempt}/${maxRetries}) to ${mailOptions.to}...`);
      const transporter = createTransporter();
      await transporter.sendMail(mailOptions);
      console.log(`✅ Email sent successfully via Gmail to ${mailOptions.to} (attempt ${attempt}/${maxRetries})`);
      return { success: true, provider: 'Gmail' };
    } catch (error: any) {
      lastError = error;
      console.error(`❌ Gmail attempt ${attempt}/${maxRetries} failed:`, error.message);

      // Don't retry on authentication errors
      if (error.code === 'EAUTH') {
        console.error('🔒 Authentication failed - check EMAIL_PASSWORD');
        return { success: false, provider: 'Gmail', error: 'Authentication failed' };
      }

      // Wait before retry (exponential backoff)
      if (attempt < maxRetries) {
        const delayMs = Math.pow(2, attempt) * 1000; // 2s, 4s, 8s
        console.log(`⏳ Retrying in ${delayMs / 1000}s...`);
        await new Promise(resolve => setTimeout(resolve, delayMs));
      }
    }
  }

  console.error(`❌ All ${maxRetries} email attempts failed for ${mailOptions.to}:`, lastError?.message);
  return { success: false, provider: 'Gmail', error: lastError?.message || 'Unknown error' };
};

// Send OTP email for verification
export const sendVerificationOTP = async (email: string, otp: string): Promise<boolean> => {
  try {
    const mailOptions = {
      from: process.env.EMAIL_FROM || `Vinty <${process.env.EMAIL_USER}>`,
      to: email,
      subject: '🎉 Verify Your Vinty Account',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Verify Your Vinty Account</title>
        </head>
        <body style="margin: 0; padding: 0; background-color: #f4f4f4; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
          <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f4f4f4; padding: 20px 0;">
            <tr>
              <td align="center">
                <table width="600" cellpadding="0" cellspacing="0" border="0" style="background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(117, 20, 182, 0.1);">
                  
                  <!-- Header with gradient -->
                  <tr>
                    <td style="background: linear-gradient(135deg, #7514B6 0%, #9B4FD6 100%); padding: 40px 30px; text-align: center;">
                      <h1 style="color: #ffffff; margin: 0; font-size: 32px; font-weight: 700; text-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                        ✨ Welcome to Vinty!
                      </h1>
                      <p style="color: #FCC11A; margin: 10px 0 0 0; font-size: 16px; font-weight: 500;">
                        Watch Videos. Earn Rewards. It's That Simple!
                      </p>
                    </td>
                  </tr>
                  
                  <!-- Content -->
                  <tr>
                    <td style="padding: 40px 30px;">
                      <p style="color: #333333; font-size: 16px; line-height: 24px; margin: 0 0 20px 0;">
                        Hi there! 👋
                      </p>
                      <p style="color: #666666; font-size: 15px; line-height: 24px; margin: 0 0 30px 0;">
                        Thank you for joining Vinty! To complete your registration and start earning real rewards, please verify your email address using the code below:
                      </p>
                      
                      <!-- OTP Box -->
                      <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 30px 0;">
                        <tr>
                          <td align="center">
                            <div style="background: linear-gradient(135deg, #7514B6 0%, #9B4FD6 100%); border-radius: 12px; padding: 3px;">
                              <div style="background-color: #ffffff; border-radius: 10px; padding: 25px 40px;">
                                <p style="color: #7514B6; font-size: 14px; margin: 0 0 10px 0; text-transform: uppercase; font-weight: 600; letter-spacing: 1px;">
                                  Your Verification Code
                                </p>
                                <h1 style="color: #7514B6; margin: 0; font-size: 42px; font-weight: 700; letter-spacing: 8px; font-family: 'Courier New', monospace;">
                                  ${otp}
                                </h1>
                              </div>
                            </div>
                          </td>
                        </tr>
                      </table>
                      
                      <p style="color: #666666; font-size: 14px; line-height: 22px; margin: 30px 0 0 0; text-align: center;">
                        ⏰ This code will expire in <strong style="color: #7514B6;">10 minutes</strong>
                      </p>
                    </td>
                  </tr>
                  
                  <!-- Security Notice -->
                  <tr>
                    <td style="background-color: #FFF9E6; padding: 20px 30px; border-top: 2px solid #FCC11A;">
                      <p style="color: #666666; font-size: 13px; line-height: 20px; margin: 0;">
                        🔒 <strong style="color: #7514B6;">Security Tip:</strong> Never share your verification code with anyone. Vinty will never ask for your code via phone or email.
                      </p>
                    </td>
                  </tr>
                  
                  <!-- Footer -->
                  <tr>
                    <td style="background-color: #7514B6; padding: 30px; text-align: center;">
                      <p style="color: #FCC11A; font-size: 18px; font-weight: 600; margin: 0 0 10px 0;">
                        � Start Earning Real Rewards!
                      </p>
                      <p style="color: #ffffff; font-size: 14px; line-height: 22px; margin: 0 0 20px 0; opacity: 0.9;">
                        Watch engaging videos, complete daily missions, and redeem your tickets for gift cards from Amazon, Netflix, Spotify, and more!
                      </p>
                      <p style="color: #ffffff; font-size: 12px; margin: 20px 0 0 0; opacity: 0.7;">
                        © 2025 Vinty. All rights reserved.
                      </p>
                      <p style="color: #FCC11A; font-size: 11px; margin: 5px 0 0 0;">
                        vinty.win
                      </p>
                    </td>
                  </tr>
                  
                </table>
                
                <!-- Disclaimer -->
                <table width="600" cellpadding="0" cellspacing="0" border="0" style="margin-top: 20px;">
                  <tr>
                    <td style="text-align: center; padding: 0 20px;">
                      <p style="color: #999999; font-size: 11px; line-height: 18px; margin: 0;">
                        If you didn't create a Vinty account, you can safely ignore this email.
                      </p>
                    </td>
                  </tr>
                </table>
                
              </td>
            </tr>
          </table>
        </body>
        </html>
      `,
    };

    const result = await sendEmailWithFallback(mailOptions);
    return result.success;
  } catch (error) {
    console.error('Failed to send verification email:', error);
    return false;
  }
};

// Send OTP email for password reset
export const sendPasswordResetOTP = async (email: string, otp: string): Promise<boolean> => {
  try {
    const mailOptions = {
      from: process.env.EMAIL_FROM || `Vinty <${process.env.EMAIL_USER}>`,
      to: email,
      subject: '🔒 Reset Your Vinty Password',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Reset Your Vinty Password</title>
        </head>
        <body style="margin: 0; padding: 0; background-color: #f4f4f4; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
          <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f4f4f4; padding: 20px 0;">
            <tr>
              <td align="center">
                <table width="600" cellpadding="0" cellspacing="0" border="0" style="background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(117, 20, 182, 0.1);">
                  
                  <!-- Header with gradient -->
                  <tr>
                    <td style="background: linear-gradient(135deg, #7514B6 0%, #9B4FD6 100%); padding: 40px 30px; text-align: center;">
                      <h1 style="color: #ffffff; margin: 0; font-size: 32px; font-weight: 700; text-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                        🔐 Password Reset
                      </h1>
                      <p style="color: #FCC11A; margin: 10px 0 0 0; font-size: 16px; font-weight: 500;">
                        Secure Your Vinty Account
                      </p>
                    </td>
                  </tr>
                  
                  <!-- Content -->
                  <tr>
                    <td style="padding: 40px 30px;">
                      <p style="color: #333333; font-size: 16px; line-height: 24px; margin: 0 0 20px 0;">
                        Hello! 👋
                      </p>
                      <p style="color: #666666; font-size: 15px; line-height: 24px; margin: 0 0 30px 0;">
                        We received a request to reset your Vinty account password. Use the verification code below to create a new password:
                      </p>
                      
                      <!-- OTP Box -->
                      <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 30px 0;">
                        <tr>
                          <td align="center">
                            <div style="background: linear-gradient(135deg, #DC3545 0%, #FF4757 100%); border-radius: 12px; padding: 3px;">
                              <div style="background-color: #ffffff; border-radius: 10px; padding: 25px 40px;">
                                <p style="color: #DC3545; font-size: 14px; margin: 0 0 10px 0; text-transform: uppercase; font-weight: 600; letter-spacing: 1px;">
                                  Your Reset Code
                                </p>
                                <h1 style="color: #DC3545; margin: 0; font-size: 42px; font-weight: 700; letter-spacing: 8px; font-family: 'Courier New', monospace;">
                                  ${otp}
                                </h1>
                              </div>
                            </div>
                          </td>
                        </tr>
                      </table>
                      
                      <p style="color: #666666; font-size: 14px; line-height: 22px; margin: 30px 0 0 0; text-align: center;">
                        ⏰ This code will expire in <strong style="color: #DC3545;">10 minutes</strong>
                      </p>
                    </td>
                  </tr>
                  
                  <!-- Security Notice -->
                  <tr>
                    <td style="background-color: #FFF0F0; padding: 20px 30px; border-top: 2px solid #DC3545;">
                      <p style="color: #666666; font-size: 13px; line-height: 20px; margin: 0;">
                        ⚠️ <strong style="color: #DC3545;">Security Alert:</strong> If you didn't request a password reset, please ignore this email and ensure your account is secure. Never share this code with anyone.
                      </p>
                    </td>
                  </tr>
                  
                  <!-- Footer -->
                  <tr>
                    <td style="background-color: #7514B6; padding: 30px; text-align: center;">
                      <p style="color: #FCC11A; font-size: 18px; font-weight: 600; margin: 0 0 10px 0;">
                        🛡️ Keep Your Account Safe
                      </p>
                      <p style="color: #ffffff; font-size: 14px; line-height: 22px; margin: 0 0 20px 0; opacity: 0.9;">
                        Always use a strong, unique password and never share your login credentials.
                      </p>
                      <p style="color: #ffffff; font-size: 12px; margin: 20px 0 0 0; opacity: 0.7;">
                        © 2025 Vinty. All rights reserved.
                      </p>
                      <p style="color: #FCC11A; font-size: 11px; margin: 5px 0 0 0;">
                        vinty.win
                      </p>
                    </td>
                  </tr>
                  
                </table>
                
                <!-- Disclaimer -->
                <table width="600" cellpadding="0" cellspacing="0" border="0" style="margin-top: 20px;">
                  <tr>
                    <td style="text-align: center; padding: 0 20px;">
                      <p style="color: #999999; font-size: 11px; line-height: 18px; margin: 0;">
                        This is an automated security email. If you didn't request this, your account is still secure.
                      </p>
                    </td>
                  </tr>
                </table>
                
              </td>
            </tr>
          </table>
        </body>
        </html>
      `,
    };

    const result = await sendEmailWithFallback(mailOptions);
    return result.success;
  } catch (error) {
    console.error('Failed to send password reset email:', error);
    return false;
  }
};