import { MissionsService } from '../services/missionsService';

/**
 * Mission event hooks to automatically update mission progress
 * when users perform relevant actions
 */
export class MissionHooks {
  
  /**
   * Hook for when a user watches an ad
   */
  static async onAdWatched(userId: string) {
    try {
      await MissionsService.updateMissionProgress(userId, 'WATCH_ADS');
      console.log(`📺 Mission progress updated for user ${userId} - ad watched`);
    } catch (error) {
      console.error('Error updating mission progress for ad watch:', error);
    }
  }

  /**
   * Hook for when a user joins a lottery room (DEPRECATED - rooms no longer used)
   */
  static async onRoomJoined(userId: string, roomType: string) {
    // Rooms are no longer used in the mission system
    console.log(`⚠️ Room join hook called but rooms are deprecated - userId: ${userId}, roomType: ${roomType}`);
  }

  /**
   * Hook for when a user invites a friend (referral)
   */
  static async onFriendInvited(userId: string) {
    try {
      await MissionsService.updateMissionProgress(userId, 'INVITE');
      console.log(`👥 Mission progress updated for user ${userId} - friend invited`);
    } catch (error) {
      console.error('Error updating mission progress for invite:', error);
    }
  }

  /**
   * Hook for when a new user signs up with a referral code
   */
  static async onReferralSignup(referrerUserId: string) {
    try {
      await MissionsService.updateMissionProgress(referrerUserId, 'INVITE');
      console.log(`🎉 Mission progress updated for referrer ${referrerUserId} - referral signup completed`);
    } catch (error) {
      console.error('Error updating mission progress for referral signup:', error);
    }
  }
}
