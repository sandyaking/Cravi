import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

/**
 * The project URL and publishable key are public by design: they ship inside
 * the app. Row Level Security in the database decides what each user can see.
 * Never put the secret / service_role key in the app.
 */
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://rcsmujroyckaobgmdcfa.supabase.co';
const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? 'sb_publishable_FTqTt169eV5VpLdFvNKa9Q_SyrpbP0G';

// During the web server render there is no browser storage, so skip persistence there.
const isServer = Platform.OS === 'web' && typeof window === 'undefined';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    storage: isServer ? undefined : AsyncStorage,
    persistSession: !isServer,
    autoRefreshToken: !isServer,
    detectSessionInUrl: Platform.OS === 'web' && !isServer,
  },
});
