import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { generateFunUsername } from '../../utils/usernameUtils';
import { generateOTP, sendVerificationOTP, sendPasswordResetOTP } from '../../services/emailService';

// Initialize Prisma Client
const prisma = new PrismaClient();
const ACCESS_SECRET = process.env.ACCESS_TOKEN_SECRET!;
const REFRESH_SECRET = process.env.REFRESH_TOKEN_SECRET!;
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

function requiredXP(level) {
  return 10 * level * level;
}

function calculateLevelAndProgress(xp) {
  let level = 1;
  let totalXPForPrev = 0;

  while (xp >= totalXPForPrev + requiredXP(level)) {
      totalXPForPrev += requiredXP(level);
      level++;
  }

  const xpIntoLevel = xp - totalXPForPrev;
  const xpForCurrentLevel = requiredXP(level);
  const progress = xpIntoLevel / xpForCurrentLevel;

  return { level, progress };
}

export const register = async (req, res) => {
  const { email, password, username: providedUsername }: { email: string; password: string; username?: string } = req.body;

  // Basic validation
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: 'Invalid email format.' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }

  try {
    // Check if email already exists
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ error: 'Email already registered.' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Use provided username or generate a unique, fun username
    var username = '';
    let unique = false;
    
    if (providedUsername && providedUsername.trim()) {
      // User provided a username, check if it's available
      const trimmedUsername = providedUsername.trim();
      
      // Basic username validation
      if (trimmedUsername.length < 3) {
        return res.status(400).json({ error: 'Username must be at least 3 characters long.' });
      }
      
      if (trimmedUsername.length > 20) {
        return res.status(400).json({ error: 'Username must be no more than 20 characters long.' });
      }
      
      if (!/^[a-zA-Z0-9_-]+$/.test(trimmedUsername)) {
        return res.status(400).json({ error: 'Username can only contain letters, numbers, underscores, and hyphens.' });
      }
      
      // Check if username is available
      const existingUsername = await prisma.user.findUnique({ where: { username: trimmedUsername } });
      if (existingUsername) {
        return res.status(409).json({ error: 'Username is already taken.' });
      }
      
      username = trimmedUsername;
      unique = true;
    } else {
      // Generate a unique, fun username
      while (!unique) {
        username = generateFunUsername(); // e.g. 'SparkTiger42'
        const check = await prisma.user.findUnique({ where: { username } });
        if (!check) unique = true;
      }
    }

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        username,
        xp: 0,
      },
    });

    // Give 2 universal starter tickets
    await prisma.ticket.createMany({
      data: Array(2).fill({ userId: user.id, source: 'SIGNUP_BONUS' }),
    });

    if (process.env.ENABLE_EARLY_ADOPTER_BONUS === 'true') {
      const EARLY_ADOPTER_START = 108;
      const EARLY_ADOPTER_LIMIT = 500;
      const EARLY_ADOPTER_BONUS = 200;
      const totalUsers = await prisma.user.count();
      if (totalUsers > EARLY_ADOPTER_START && totalUsers <= EARLY_ADOPTER_START + EARLY_ADOPTER_LIMIT) {
        await prisma.ticket.createMany({
          data: Array(EARLY_ADOPTER_BONUS).fill({ userId: user.id, source: 'EARLY_ADOPTER_BONUS' }),
        });
      }
    }

    // Count unspent tickets
    const ticketCount = await prisma.ticket.count({
      where: { userId: user.id, usedForRedemption: false },
    });

    // Generate tokens
    const payload = { userId: user.id };
    const accessToken = jwt.sign(payload, ACCESS_SECRET, { expiresIn: '15m' });
    const refreshToken = jwt.sign(payload, REFRESH_SECRET, { expiresIn: '30d' });

    const { level, progress } = calculateLevelAndProgress(user.xp);

    // Optionally send email verification OTP
    const sendEmailVerification = req.body.sendEmailVerification;
    let generatedOTP = null; // For testing purposes only - REMOVE IN PRODUCTION
    
    if (sendEmailVerification) {
      try {
        const otp = generateOTP();
        generatedOTP = otp; // Store for testing - REMOVE IN PRODUCTION
        
        const expiresAt = new Date();
        expiresAt.setMinutes(expiresAt.getMinutes() + 10); // 10 minutes expiry

        await prisma.emailOTP.create({
          data: {
            email,
            otp,
            type: 'EMAIL_VERIFICATION',
            expiresAt,
          },
        });

        await sendVerificationOTP(email, otp);
      } catch (emailError) {
        console.error('Failed to send verification email:', emailError);
        // Don't fail registration if email sending fails
      }
    }

    return res.status(201).json({
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        balance: user.balance,
        tickets: ticketCount,
        withdrawalThreshold: user.withdrawalThreshold,
        isBanned: user.isBanned,
        isVerified: user.isVerified || false,
        xp: user.xp,
        level: level,
        levelProgress: progress,
      },
      emailVerificationSent: sendEmailVerification || false,
    });
  } catch (err) {
    console.error('❌ Registration error:', err);
    return res.status(500).json({ error: 'Internal server error during registration.' });
  }
};

export const login = async (req, res) => {
  console.log('ACCESS_SECRET:', ACCESS_SECRET);
console.log('REFRESH_SECRET:', REFRESH_SECRET); 
  const { emailOrUsername, password } = req.body;

  // Basic validation
  if (!emailOrUsername || !password) {
    return res.status(400).json({ error: 'Email/username and password are required' });
  }

  try {
    // Find user by either email or username
    const user = await prisma.user.findFirst({ 
      where: { 
        OR: [
          { email: emailOrUsername },
          { username: emailOrUsername }
        ]
      } 
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const payload = { userId: user.id };
    const accessToken = jwt.sign(payload, ACCESS_SECRET, { expiresIn: '15m' });
    const refreshToken = jwt.sign(payload, REFRESH_SECRET, { expiresIn: '30d' });

    // Update streak on login (async, don't block response)
    const { StreakService } = await import('../../services/streakService');
    let streakInfo = { currentStreak: 0, longestStreak: 0, streakBroken: false };
    try {
      streakInfo = await StreakService.updateStreakOnLogin(user.id);
    } catch (streakError) {
      console.error('Error updating streak:', streakError);
    }

    // Refetch user to get latest data (including isVerified, streak updates, etc.)
    const freshUser = await prisma.user.findUnique({
      where: { id: user.id }
    });

    const ticketCount = await prisma.ticket.count({
      where: { userId: user.id, usedForRedemption: false },
    });

    const totalAds = await prisma.adView.count({ where: { userId: user.id } });
    const totalWinnings = await prisma.lotteryWinner.aggregate({
      where: { userId: user.id },
      _sum: { prize: true },
    });

    const { level, progress } = calculateLevelAndProgress(freshUser.xp);

    res.json({
      accessToken,
      refreshToken,
      user: {
        id: freshUser.id,
        email: freshUser.email,
        balance: freshUser.balance,
        tickets: ticketCount,
        username: freshUser.username,
        withdrawalThreshold: freshUser.withdrawalThreshold,
        isVerified: freshUser.isVerified,
        level,
        levelProgress: Number(progress.toFixed(2)),
        totalAds,
        totalWinnings: Number(totalWinnings._sum.prize || 0),
        avatarUrl: freshUser.avatarUrl,
        isBanned: freshUser.isBanned,
        currentStreak: streakInfo.currentStreak,
        longestStreak: streakInfo.longestStreak,
        streakBroken: streakInfo.streakBroken,
      },
    });
  } catch (err) {
    console.error('Login failed:', err);
    res.status(500).json({ error: 'Login failed' });
  }
};

export const refreshToken = async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(401).json({ error: 'Refresh token required' });
  }

  try {
    const payload = jwt.verify(refreshToken, REFRESH_SECRET) as { userId: string };
    const userId = payload.userId;

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if user is banned
    if (user.isBanned) {
      return res.status(403).json({ error: 'Account is banned' });
    }

    const accessToken = jwt.sign({ userId }, ACCESS_SECRET, { expiresIn: '15m' });
    const newRefreshToken = jwt.sign({ userId }, REFRESH_SECRET, { expiresIn: '30d' });

    // Get user data to keep frontend in sync
    const ticketCount = await prisma.ticket.count({
      where: { userId: user.id, usedForRedemption: false },
    });

    const totalAds = await prisma.adView.count({ where: { userId: user.id } });
    const totalWinnings = await prisma.lotteryWinner.aggregate({
      where: { userId: user.id },
      _sum: { prize: true },
    });

    const { level, progress } = calculateLevelAndProgress(user.xp);

    console.log('✅ Refresh token success, sending new access token');
    return res.status(200).json({ 
      accessToken, 
      refreshToken: newRefreshToken,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        balance: user.balance,
        tickets: ticketCount,
        withdrawalThreshold: user.withdrawalThreshold,
        level,
        levelProgress: Number(progress.toFixed(2)),
        totalAds,
        totalWinnings: Number(totalWinnings._sum.prize || 0),
        avatarUrl: user.avatarUrl,
        isBanned: user.isBanned,
      },
    });
  } catch (err) {
    console.error('❌ Invalid refresh token:', err);
    return res.status(403).json({ error: 'Invalid refresh token' });
  }
};

// Verify Email OTP
export const verifyEmailOTP = async (req, res) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    return res.status(200).json({ error: 'Email and OTP are required' });
  }

  try {
    const otpRecord = await prisma.emailOTP.findFirst({
      where: {
        email,
        otp,
        type: 'EMAIL_VERIFICATION',
        verified: false,
        expiresAt: { gt: new Date() },
      },
    });

    if (!otpRecord) {
      return res.status(200).json({ error: 'Invalid or expired OTP' });
    }

    // Mark OTP as verified and update user
    await prisma.$transaction([
      prisma.emailOTP.update({
        where: { id: otpRecord.id },
        data: { verified: true },
      }),
      prisma.user.update({
        where: { email },
        data: { isVerified: true },
      }),
    ]);

    res.status(200).json({ 
      message: 'Email verified successfully! Your account is now verified.' 
    });
  } catch (error) {
    console.error('Email OTP verification error:', error);
    res.status(200).json({ error: 'Failed to verify email' });
  }
};

// Google Sign In
export const googleSignIn = async (req, res) => {
  const { idToken, accessToken: googleAccessToken } = req.body;

  if (!idToken && !googleAccessToken) {
    return res.status(400).json({ error: 'Google ID token or access token is required' });
  }

  try {
    let email, name, picture;

    // Try ID Token first (preferred method)
    if (idToken && idToken.startsWith('eyJ')) {
      // Verify Google ID token
      const ticket = await googleClient.verifyIdToken({
        idToken,
        audience: process.env.GOOGLE_CLIENT_ID,
      });

      const payload = ticket.getPayload();
      if (!payload) {
        return res.status(400).json({ error: 'Invalid Google token' });
      }

      email = payload.email;
      name = payload.name;
      picture = payload.picture;
    }
    // Fallback: Use Access Token to fetch user info
    else if (googleAccessToken || (idToken && idToken.startsWith('ya29'))) {
      const tokenToUse = googleAccessToken || idToken;

      // Fetch user info from Google
      const response = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: {
          'Authorization': `Bearer ${tokenToUse}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch user info from Google');
      }

      const userInfo = await response.json();
      email = userInfo.email;
      name = userInfo.name;
      picture = userInfo.picture;
    } else {
      return res.status(400).json({ error: 'Invalid token format' });
    }

    // Check if user exists
    let user = await prisma.user.findUnique({ where: { email } });
    const isNewUser = !user;

    if (!user) {
      // Create new user
      let username = '';
      let unique = false;

      // Generate unique username
      while (!unique) {
        username = generateFunUsername();
        const check = await prisma.user.findUnique({ where: { username } });
        if (!check) unique = true;
      }

      user = await prisma.user.create({
        data: {
          email,
          password: '', // No password for OAuth users
          username,
          avatarUrl: picture,
          xp: 0,
          isVerified: true, // OAuth emails are pre-verified
        },
      });

      // Give starter tickets
      await prisma.ticket.createMany({
        data: Array(2).fill({ userId: user.id, source: 'SIGNUP_BONUS' }),
      });

      if (process.env.ENABLE_EARLY_ADOPTER_BONUS === 'true') {
        const EARLY_ADOPTER_START = 108;
        const EARLY_ADOPTER_LIMIT = 500;
        const EARLY_ADOPTER_BONUS = 200;
        const totalUsers = await prisma.user.count();
        if (totalUsers > EARLY_ADOPTER_START && totalUsers <= EARLY_ADOPTER_START + EARLY_ADOPTER_LIMIT) {
          await prisma.ticket.createMany({
            data: Array(EARLY_ADOPTER_BONUS).fill({ userId: user.id, source: 'EARLY_ADOPTER_BONUS' }),
          });
        }
      }
    }

    // Generate tokens
    const jwtPayload = { userId: user.id };
    const newAccessToken = jwt.sign(jwtPayload, ACCESS_SECRET, { expiresIn: '15m' });
    const refreshToken = jwt.sign(jwtPayload, REFRESH_SECRET, { expiresIn: '30d' });

    const ticketCount = await prisma.ticket.count({
      where: { userId: user.id, usedForRedemption: false },
    });

    const { level, progress } = calculateLevelAndProgress(user.xp);

    res.json({
      accessToken: newAccessToken,
      refreshToken,
      isNewUser,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        balance: user.balance,
        tickets: ticketCount,
        withdrawalThreshold: user.withdrawalThreshold,
        isVerified: user.isVerified,
        level,
        levelProgress: Number(progress.toFixed(2)),
        avatarUrl: user.avatarUrl,
        isBanned: user.isBanned,
      },
    });
  } catch (error) {
    console.error('Google sign-in error:', error);
    res.status(500).json({ error: 'Google sign-in failed' });
  }
};

// Apple Sign In (simplified - you'll need to implement Apple JWT verification)
export const appleSignIn = async (req, res) => {
  const { identityToken, user: appleUser } = req.body;

  if (!identityToken) {
    return res.status(400).json({ error: 'Apple identity token is required' });
  }

  try {
    // Note: You'll need to implement Apple JWT verification here
    // This is a simplified version

    // For now, we'll assume the token is valid and extract email from appleUser
    const email = appleUser?.email;

    if (!email) {
      return res.status(400).json({ error: 'Email is required for Apple sign-in' });
    }

    // Check if user exists
    let user = await prisma.user.findUnique({ where: { email } });
    const isNewUser = !user;

    if (!user) {
      // Create new user
      let username = '';
      let unique = false;

      while (!unique) {
        username = generateFunUsername();
        const check = await prisma.user.findUnique({ where: { username } });
        if (!check) unique = true;
      }

      user = await prisma.user.create({
        data: {
          email,
          password: '', // No password for OAuth users
          username,
          xp: 0,
          isVerified: true, // OAuth emails are pre-verified
        },
      });

      // Give starter tickets
      await prisma.ticket.createMany({
        data: Array(2).fill({ userId: user.id, source: 'SIGNUP_BONUS' }),
      });

      if (process.env.ENABLE_EARLY_ADOPTER_BONUS === 'true') {
        const EARLY_ADOPTER_START = 108;
        const EARLY_ADOPTER_LIMIT = 500;
        const EARLY_ADOPTER_BONUS = 200;
        const totalUsers = await prisma.user.count();
        if (totalUsers > EARLY_ADOPTER_START && totalUsers <= EARLY_ADOPTER_START + EARLY_ADOPTER_LIMIT) {
          await prisma.ticket.createMany({
            data: Array(EARLY_ADOPTER_BONUS).fill({ userId: user.id, source: 'EARLY_ADOPTER_BONUS' }),
          });
        }
      }
    }

    // Generate tokens
    const jwtPayload = { userId: user.id };
    const newAccessToken = jwt.sign(jwtPayload, ACCESS_SECRET, { expiresIn: '15m' });
    const refreshToken = jwt.sign(jwtPayload, REFRESH_SECRET, { expiresIn: '30d' });

    const ticketCount = await prisma.ticket.count({
      where: { userId: user.id, usedForRedemption: false },
    });

    const { level, progress } = calculateLevelAndProgress(user.xp);

    res.json({
      accessToken: newAccessToken,
      refreshToken,
      isNewUser,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        balance: user.balance,
        tickets: ticketCount,
        withdrawalThreshold: user.withdrawalThreshold,
        isVerified: user.isVerified,
        level,
        levelProgress: Number(progress.toFixed(2)),
        avatarUrl: user.avatarUrl,
        isBanned: user.isBanned,
      },
    });
  } catch (error) {
    console.error('Apple sign-in error:', error);
    res.status(500).json({ error: 'Apple sign-in failed' });
  }
};

// Forgot Password
export const forgotPassword = async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }

  try {
    // Check if user exists
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      // Don't reveal if email exists or not for security
      return res.json({ message: 'If the email exists, a reset code has been sent' });
    }

    // Generate OTP
    const otp = generateOTP();
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 10); // 10 minutes expiry

    // Save OTP to database
    await prisma.emailOTP.create({
      data: {
        email,
        otp,
        type: 'PASSWORD_RESET',
        expiresAt,
      },
    });

    // Send email
    const emailSent = await sendPasswordResetOTP(email, otp);
    
    if (!emailSent) {
      return res.status(500).json({ error: 'Failed to send reset email' });
    }

    res.json({ 
      message: 'If the email exists, a reset code has been sent',
      // ⚠️ TESTING ONLY - REMOVE IN PRODUCTION ⚠️
      otp: otp
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Failed to process forgot password request' });
  }
};

// Verify Password Reset OTP
export const verifyPasswordResetOTP = async (req, res) => {
  const { email, otp, newPassword } = req.body;

  if (!email || !otp || !newPassword) {
    return res.status(400).json({ error: 'Email, OTP, and new password are required' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long' });
  }

  try {
    // Verify OTP
    const otpRecord = await prisma.emailOTP.findFirst({
      where: {
        email,
        otp,
        type: 'PASSWORD_RESET',
        verified: false,
        expiresAt: { gt: new Date() },
      },
    });

    if (!otpRecord) {
      return res.status(400).json({ error: 'Invalid or expired OTP' });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update user password
    await prisma.user.update({
      where: { email },
      data: { password: hashedPassword },
    });

    // Mark OTP as verified
    await prisma.emailOTP.update({
      where: { id: otpRecord.id },
      data: { verified: true },
    });

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Password reset verification error:', error);
    res.status(500).json({ error: 'Failed to reset password' });
  }
};

// Change Password (for authenticated users)
export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const userId = req.userId; // From auth middleware

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current password and new password are required' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters long' });
  }

  try {
    // Get user
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    // Hash new password
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedNewPassword },
    });

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Failed to change password' });
  }
};

// Logout (optional - for token blacklisting if needed)
export const logout = async (req, res) => {
  // Since we're using stateless JWTs, logout is typically handled on the frontend
  // by removing the tokens from storage. However, we can track this for analytics
  // or implement token blacklisting if needed in the future.
  
  const userId = req.userId;
  
  try {
    // Optional: Update last logout time or track logout event
    await prisma.user.update({
      where: { id: userId },
      data: { lastLoginAt: new Date() }, // You might want to add lastLogoutAt field
    });

    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Failed to logout' });
  }
};

// Resend Verification Email
export const resendVerificationEmail = async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }

  try {
    // Check if user exists
    const user = await prisma.user.findUnique({ where: { email } });
    
    if (!user) {
      // Don't reveal if email exists or not for security
      return res.json({ 
        message: 'If the email exists and is not verified, a verification code has been sent' 
      });
    }

    // Check if already verified
    if (user.isVerified) {
      return res.status(400).json({ 
        error: 'Email is already verified',
        isVerified: true 
      });
    }

    // Rate limiting: Check if OTP was sent recently (within last 2 minutes)
    const recentOTP = await prisma.emailOTP.findFirst({
      where: {
        email,
        type: 'EMAIL_VERIFICATION',
        createdAt: {
          gte: new Date(Date.now() - 2 * 60 * 1000), // 2 minutes ago
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (recentOTP) {
      return res.status(429).json({ 
        error: 'Please wait 2 minutes before requesting another verification code',
        retryAfter: 120 // seconds
      });
    }

    // Generate new OTP
    const otp = generateOTP();
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 10); // 10 minutes expiry

    // Save OTP to database
    await prisma.emailOTP.create({
      data: {
        email,
        otp,
        type: 'EMAIL_VERIFICATION',
        expiresAt,
      },
    });

    // Send email
    await sendVerificationOTP(email, otp);

    res.json({ 
      success: true,
      message: 'Verification code sent successfully',
      expiresIn: 600 // seconds (10 minutes)
    });

  } catch (error) {
    console.error('Resend verification email error:', error);
    res.status(500).json({ error: 'Failed to send verification email' });
  }
};
