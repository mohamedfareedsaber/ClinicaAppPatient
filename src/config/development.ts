import { env } from '@/config/env';

/**
 * Development utilities must never be reachable from a production bundle.
 * The EAS production profile is checked as a second guard in addition to the
 * React Native compile-time development flag.
 */
export const developmentToolsEnabled = __DEV__ && !env.isProduction;

/** Demo doctor portal — visible in development only, never in production builds. */
export const doctorPortalEnabled = developmentToolsEnabled;
