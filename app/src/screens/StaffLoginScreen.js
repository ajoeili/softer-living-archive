// Staff login with email and password.
// Logging in replaces the phone's anonymous participant session with the staff account.

import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Button,
  StyleSheet,
  Text,
  TextInput,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { supabase } from "../lib/supabase";

export default function StaffLoginScreen({ navigation }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  async function logIn() {
    setIsLoggingIn(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      // Tell a wrong password apart from a missing connection, so the message is actually helpful
      const wrongPassword = error.code === "invalid_credentials";
      Alert.alert(
        "Couldn't log in",
        wrongPassword
          ? "Check your email and password and try again."
          : "Check your internet connection and try again.",
      );
      setIsLoggingIn(false);
      return;
    }

    // Having an account isn't enough: the user must also be an approved row in the staff table.
    // If not, log out again (App.js then turns the phone back into an anonymous participant).
    const { data: isStaff } = await supabase.rpc("is_staff");
    if (!isStaff) {
      Alert.alert(
        "No staff access",
        "Your account hasn't been approved as staff yet.",
      );
      await supabase.auth.signOut();
      return;
    }

    // replace: "back" from the staff area goes to Home, not back to the login form
    navigation.replace("StaffHome");
  }

  return (
    <KeyboardAwareScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      bottomOffset={24}
    >
      <Text style={styles.title}>Staff login</Text>
      <Text style={styles.body}>
        For SOFTER staff who create events and see results.
      </Text>

      <TextInput
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        placeholder="Email"
        accessibilityLabel="Email"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />
      <TextInput
        style={styles.input}
        value={password}
        onChangeText={setPassword}
        placeholder="Password"
        accessibilityLabel="Password"
        secureTextEntry
        autoComplete="password"
      />

      {isLoggingIn ? (
        <ActivityIndicator size="large" />
      ) : (
        <Button title="Log in" onPress={logIn} disabled={!email || !password} />
      )}
      <Button
        title="No account? Apply for staff access"
        onPress={() => navigation.navigate("StaffSignUp")}
      />
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  // flexGrow instead of flex: keeps the form centred but still scrollable when the keyboard is open
  container: { flexGrow: 1, padding: 24, gap: 16, justifyContent: "center" },
  title: { fontSize: 26, fontWeight: "700" },
  body: { fontSize: 16, color: "#444" },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
});
