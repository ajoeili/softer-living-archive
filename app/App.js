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
      // 1. Is the user already logged in?
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        setSession(data.session);
        return;
      }

      // 2. If not: log in anonymously
      const { data: signInData, error: signInError } =
        await supabase.auth.signInAnonymously();

      if (signInError) {
        setError(signInError.message);
        return;
      }

      setSession(signInData.session);
    }

    startSession();

    // Keep the app in sync when someone logs in or out
    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, newSession) => {
        setSession(newSession);

        // After a staff member logs out, become an anonymous participant again
        if (event === "SIGNED_OUT") {
          setTimeout(() => supabase.auth.signInAnonymously(), 0);
        }
      },
    );

    // Stop listening when the app closes
    return () => listener.subscription.unsubscribe();
  }, []);

  if (error) {
    return (
      <View style={styles.container}>
        <Text>Something went wrong: {error}</Text>
      </View>
    );
  }

  if (!session) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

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
