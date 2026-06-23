/**
 * Validates required environment variables at startup.
 * Fails fast in production so misconfiguration cannot silently break gift cards or auth.
 */
export function validateEnv(): void {
  const isProd = process.env.NODE_ENV === 'production';
  const required = ['DATABASE_URL', 'ACCESS_TOKEN_SECRET', 'REFRESH_TOKEN_SECRET'];

  if (isProd) {
    required.push('GIFT_CARD_ENCRYPTION_KEY');
  }

  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  if (isProd && process.env.ACCESS_TOKEN_SECRET === 'secret') {
    throw new Error('ACCESS_TOKEN_SECRET must not use the default value in production');
  }
}
