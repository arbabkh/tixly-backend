import cron from 'node-cron';
import { MissionsService } from '../services/missionsService';
import { generateDailyMissions } from './missionSeeder';

export const startMissionScheduler = () => {
  console.log('🚀 Starting mission scheduler...');

  // Daily reset at 00:00 UTC
  cron.schedule('0 0 * * *', async () => {
    console.log('🌅 Daily mission reset triggered at 00:00 UTC');
    
    try {
      // Reset daily progress and continuous missions
      await MissionsService.resetDailyProgress();
      
      // Generate new daily missions for today
      await generateDailyMissions();
      
      console.log('✅ Daily mission reset completed successfully');
    } catch (error) {
      console.error('❌ Error during daily mission reset:', error);
    }
  }, {
    timezone: 'UTC'
  });

  console.log('✅ Mission scheduler started successfully');
};

// Export function to run mission scheduler
export const runMissionScheduler = startMissionScheduler;
