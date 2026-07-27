function getEnvVar(key: string, required = true): string {
  const value = process.env[key];
  // Don't throw during build time - only at runtime
  if (!value && required && typeof window !== 'undefined') {
    console.warn(`Missing environment variable: ${key}`);
  }
  return value || '';
}

export const env = {
  APP_URL: getEnvVar('NEXT_PUBLIC_APP_URL', false) || 'http://localhost:3000',
  NODE_ENV: process.env.NODE_ENV || 'development',
  IS_PRODUCTION: process.env.NODE_ENV === 'production',
} as const;

// Required env vars for different features.
//
// `core` used to be the two Supabase keys and `admin` the service-role key. Both are
// gone: there is one connection string now, and admin work runs on the same `dhos_app`
// role as everything else. Leaving Supabase in this list would have made the app refuse
// to start without credentials nothing reads.
const REQUIRED_ENV_VARS = {
  core: ['DATABASE_URL'],
  billing: ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET'],
  webhook: ['RAZORPAY_WEBHOOK_SECRET'],
  cron: ['CRON_SECRET'],
  admin: ['DATABASE_URL'],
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
