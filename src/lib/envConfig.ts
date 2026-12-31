/**
 * Central Environment Configuration Hub
 * Every public & admin service reads its URLs, keys, buckets, and feature toggles from here.
 * Configure values in `.env` (local) or Vercel -> Settings -> Environment Variables.
 */

function readEnv(key: string, fallback = ''): string {
  const val = (import.meta.env as Record<string, string | undefined>)[key];
  if (typeof val === 'string' && val.trim().length > 0) {
    return val.trim();
  }
  return fallback;
}

function readBool(key: string, fallback: boolean): boolean {
  const raw = readEnv(key, '').toLowerCase();
  if (raw === 'true' || raw === '1' || raw === 'yes') return true;
  if (raw === 'false' || raw === '0' || raw === 'no') return false;
  return fallback;
}

export const ENV_CONFIG = {
  supabaseUrl: readEnv('VITE_SUPABASE_URL'),
  supabaseAnonKey: readEnv('VITE_SUPABASE_ANON_KEY'),
  mediaBucket: readEnv('VITE_STORAGE_MEDIA_BUCKET', 'universe-media'),
  audioBucket: readEnv('VITE_STORAGE_AUDIO_BUCKET', 'universe-audio'),

  adminEmail: readEnv('VITE_ADMIN_EMAIL', 'admin@am.com'),

  googleMapsApiKey: readEnv('VITE_GOOGLE_MAPS_API_KEY'),

  appName: readEnv('VITE_APP_NAME', 'Our Little Universe'),
  appUrl: readEnv('VITE_APP_URL', typeof window !== 'undefined' ? window.location.origin : ''),
  storyStartDate: readEnv('VITE_STORY_START_DATE', '31 July 2023'),

  enablePasscodeByDefault: readBool('VITE_ENABLE_PASSCODE', false),
  passcodeValue: readEnv('VITE_PASSCODE_VALUE', '310723'),
  passcodeHint: readEnv('VITE_PASSCODE_HINT', 'The day we started talking (DDMMYY)'),

  countdownLabel: readEnv('VITE_COUNTDOWN_LABEL', 'Until New Year 2027'),
  countdownTarget: readEnv('VITE_COUNTDOWN_TARGET', '2027-01-01T00:00:00+05:00'),
  timeCapsuleDate: readEnv('VITE_TIME_CAPSULE_DATE', '2027-01-01T00:00:00+05:00'),

  enableNotifications: readBool('VITE_ENABLE_NOTIFICATIONS', true),
} as const;

export function isSupabaseConfigured(): boolean {
  return (
    Boolean(ENV_CONFIG.supabaseUrl) &&
    Boolean(ENV_CONFIG.supabaseAnonKey) &&
    !ENV_CONFIG.supabaseUrl.includes('YOUR_PROJECT_ID') &&
    !ENV_CONFIG.supabaseAnonKey.includes('YOUR_SUPABASE_ANON_KEY')
  );
}
