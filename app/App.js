// Entry point of the app.
// Makes sure there is always a checked-in user before any screen is shown:
// participants are signed in anonymously, staff log in with email later.

import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { supabase } from "./src/lib/supabase";
import AppNavigator from "./src/navigation/AppNavigator";

export default function App() {
  const [session, setSession] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function startSession() {
      // 1. Reuse the session saved on the phone, so participants keep their history
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        setSession(data.session);
        return;
      }

      // 2. First time: sign in anonymously, so participants never need a name, email or password
      const { data: signInData, error: signInError } =
        await supabase.auth.signInAnonymously();

      if (signInError) {
        setError(signInError.message);
        return;
      }

      setSession(signInData.session);
    }

    startSession();

    // Keep the app in sync when a staff member logs in or out
    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, newSession) => {
        setSession(newSession);

        // After a staff member logs out, the phone becomes an anonymous participant again.
        // setTimeout: Supabase advises against calling auth functions directly inside this listener.
        if (event === "SIGNED_OUT") {
          setTimeout(() => supabase.auth.signInAnonymously(), 0);
        }
      },
    );

    // Clean up: stop listening when the component is removed
    return () => listener.subscription.unsubscribe();
  }, []);

  if (error) {
    return (
      <View style={styles.container}>
        <Text>Something went wrong: {error}</Text>
      </View>
    );
  }

  // Wait until there is a user, since every screen depends on it
  if (!session) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  // KeyboardProvider makes keyboard handling work the same way on iOS and Android
  return (
    <KeyboardProvider>
      <AppNavigator />
    </KeyboardProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
});
