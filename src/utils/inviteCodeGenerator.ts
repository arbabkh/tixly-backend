/**
 * Invite Code Generator Utility
 * Generates unique 6-character alphanumeric codes for user invites
 */

const CHARACTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const CODE_LENGTH = 6;

/**
 * Generate a random 6-character alphanumeric code
 * Example: AC242F, XY9Z1K
 */
export function generateInviteCode(): string {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    const randomIndex = Math.floor(Math.random() * CHARACTERS.length);
    code += CHARACTERS[randomIndex];
  }
  return code;
}

/**
 * Validate invite code format
 * Must be exactly 6 characters, alphanumeric
 */
export function isValidInviteCodeFormat(code: string): boolean {
  if (!code || typeof code !== 'string') return false;
  if (code.length !== CODE_LENGTH) return false;
  
  const regex = /^[A-Z0-9]{6}$/;
  return regex.test(code.toUpperCase());
}

/**
 * Generate invite link
 * Format: https://vinty.app/invite/AC242F
 */
export function generateInviteLink(code: string): string {
  const baseUrl = process.env.FRONTEND_URL || 'https://vinty.app';
  return `${baseUrl}/invite/${code}`;
}

/**
 * Extract code from invite link
 * Input: https://vinty.app/invite/AC242F
 * Output: AC242F
 */
export function extractCodeFromLink(link: string): string | null {
  try {
    const url = new URL(link);
    const parts = url.pathname.split('/');
    const code = parts[parts.length - 1];
    
    if (isValidInviteCodeFormat(code)) {
      return code.toUpperCase();
    }
    return null;
  } catch (error) {
    return null;
  }
}

/**
 * Calculate invite code expiration date (1 year from now)
 */
export function getInviteCodeExpirationDate(): Date {
  const expiresAt = new Date();
  expiresAt.setFullYear(expiresAt.getFullYear() + 1);
  return expiresAt;
}

export default {
  generateInviteCode,
  isValidInviteCodeFormat,
  generateInviteLink,
  extractCodeFromLink,
  getInviteCodeExpirationDate,
};

