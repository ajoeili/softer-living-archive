import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

export const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.EXPO_PUBLIC_SUPABASE_KEY,
  {
    auth: {
      storage: AsyncStorage,     // gem sessionen på telefonen
      autoRefreshToken: true,    // forny login-token automatisk
      persistSession: true,      // husk brugeren mellem genstarter
      detectSessionInUrl: false, // kun relevant i browsere
    },
  }
);

// Forny kun token, mens appen er åben (sparer batteri og undgår fejl i baggrunden)
AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});