import express from 'express';
import dotenv from 'dotenv';
import { validateEnv } from './config/env';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import { PrismaClient } from '@prisma/client';
import authRoutes from './modules/auth/routes';
import ticketRoutes from './modules/tickets/routes';
import withdrawalRoutes from './modules/withdrawals/routes';
import adminRoutes from './modules/admin/routes';
import lotteryRoutes from './modules/lotteries/routes';
import userRoutes from './modules/users/routes';
import adRoutes from './modules/ads/routes';
import missionRoutes from './modules/missions/routes';
import gameRoutes from './modules/games/routes';
import leaderboardRoutes from './modules/leaderboard/routes';
import packageRoutes from './modules/packages/routes';
import economicsRoutes from './modules/packages/economicsRoutes';
import giftCardRoutes from './modules/giftCards/routes';
import notificationRoutes from './modules/notifications/routes';
import badgeRoutes from './modules/badges/routes';
import inviteRoutes from './modules/invites/routes';

import { authenticateUser } from './middlewares/auth';
import { startCronJobs } from './jobs/cron';
import { apiLimiter, adminLimiter } from './middlewares/rateLimiter';

dotenv.config();
validateEnv();

const app = express();

const prisma = new PrismaClient();

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }, // Allow static files to be loaded
}));

// CORS configuration - allows all origins for mobile apps
// Mobile apps (React Native, Flutter, native) are NOT subject to CORS
app.use(cors());

// Body parser middleware
app.use(express.json());

// Serve static files (images, etc.)
app.use('/static', express.static(path.join(__dirname, '../public')));

// Apply rate limiting to all API routes
app.use('/api/', apiLimiter);

// Routes with authentication
app.use('/api/auth', authRoutes);
app.use('/api/tickets', authenticateUser, ticketRoutes);
app.use('/api/withdrawals', authenticateUser, withdrawalRoutes);
app.use('/api/admin', adminLimiter, adminRoutes); // Admin has higher rate limit
app.use('/api/lottery', lotteryRoutes);
app.use('/api/user', userRoutes);
app.use('/api/ads', adRoutes);
app.use('/api/missions', missionRoutes);
app.use('/api/games', gameRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/packages', packageRoutes);
app.use('/api/packages', economicsRoutes);
app.use('/api/gift-cards', giftCardRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/badges', badgeRoutes);
app.use('/api/invites', inviteRoutes);

const PORT = process.env.PORT || 3001;
app.listen(PORT, async () => {
  console.log(`🚀 Tixly Backend Server is running on port ${PORT}`);
  
  // Start all cron jobs (missions, lotteries, draws)
  try {
    startCronJobs();
    console.log('✅ All cron jobs initialized successfully');
  } catch (error) {
    console.error('❌ Error initializing cron jobs:', error);
  }
});