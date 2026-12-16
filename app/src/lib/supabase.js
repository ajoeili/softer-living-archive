// Shared Supabase client used by the whole app.
// The publishable key is safe to ship in the app: access to data is controlled by
// Row Level Security (RLS) in the database, not by keeping the key secret.

import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { AppState } from "react-native";

export const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.EXPO_PUBLIC_SUPABASE_KEY,
  {
    auth: {
      storage: AsyncStorage, // save the session on the phone
      autoRefreshToken: true, // renew the login token automatically
      persistSession: true, // remember the user between app restarts
      detectSessionInUrl: false, // only relevant in web browsers
    },
  },
);

// App lifecycle: only refresh the token while the app is in the foreground
// (saves battery and avoids failed requests in the background)
AppState.addEventListener("change", (state) => {
  if (state === "active") {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});
