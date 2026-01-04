function getEnvVar(key: string, required = true): string {
  const value = process.env[key];
  // Don't throw during build time - only at runtime
  if (!value && required && typeof window !== 'undefined') {
    console.warn(`Missing environment variable: ${key}`);
  }
  return value || '';
}

export const env = {
  SUPABASE_URL: getEnvVar('NEXT_PUBLIC_SUPABASE_URL', false) || '',
  SUPABASE_ANON_KEY: getEnvVar('NEXT_PUBLIC_SUPABASE_ANON_KEY', false) || '',
  SUPABASE_SERVICE_KEY: getEnvVar('SUPABASE_SERVICE_ROLE_KEY', false) || '',
  APP_URL: getEnvVar('NEXT_PUBLIC_APP_URL', false) || 'http://localhost:3000',
  NODE_ENV: process.env.NODE_ENV || 'development',
  IS_PRODUCTION: process.env.NODE_ENV === 'production',
} as const;

// Required env vars for different features
const REQUIRED_ENV_VARS = {
  core: ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY'],
  billing: ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET'],
  webhook: ['RAZORPAY_WEBHOOK_SECRET'],
  cron: ['CRON_SECRET'],
  admin: ['SUPABASE_SERVICE_ROLE_KEY'],
} as const;

/**
 * Validate environment variables on startup
 * Call this in server-side code (API routes, server components)
 */
export function validateEnv(features: (keyof typeof REQUIRED_ENV_VARS)[] = ['core']): {
  valid: boolean;
  missing: string[];
} {
  const missing: string[] = [];
  
  for (const feature of features) {
    const vars = REQUIRED_ENV_VARS[feature];
    for (const varName of vars) {
      if (!process.env[varName]) {
        missing.push(varName);
      }
    }
  }
  
  return {
    valid: missing.length === 0,
    missing,
  };
}

/**
 * Validate and throw if critical env vars missing
 * Use in API routes that require specific features
 */
export function requireEnv(features: (keyof typeof REQUIRED_ENV_VARS)[]): void {
  const { valid, missing } = validateEnv(features);
  
  if (!valid) {
    const error = `Missing required environment variables: ${missing.join(', ')}`;
    console.error(error);
    throw new Error(error);
  }
}
