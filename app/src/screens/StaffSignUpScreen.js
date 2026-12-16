// Staff sign-up: a new staff member creates an account and applies for access.
// An approved staff member then approves the application in the app (StaffMembersScreen),
// so the association can manage staff without needing access to Supabase.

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

export default function StaffSignUpScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSending, setIsSending] = useState(false);

  async function apply() {
    setIsSending(true);

    // 1. Create the account (this replaces the anonymous session)
    const { error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });
    if (signUpError) {
      Alert.alert("Couldn't create the account", signUpError.message);
      setIsSending(false);
      return;
    }

    // 2. Apply for staff access. user_id and approved = false are set by the database.
    //    RLS only allows inserting your own row with approved = false, so no one can approve themselves.
    const { error: applyError } = await supabase
      .from("staff")
      .insert({ email: email.trim() });
    if (applyError) {
      Alert.alert("Couldn't send your application", "Please try again.");
      setIsSending(false);
      return;
    }

    // 3. Log out again until approved (the app becomes anonymous again automatically)
    Alert.alert(
      "Application sent",
      "A SOFTER staff member needs to approve your account. You can log in once you're approved.",
      [{ text: "OK", onPress: () => supabase.auth.signOut() }],
    );
  }

  return (
    <KeyboardAwareScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      bottomOffset={24}
    >
      <Text style={styles.title}>Apply for staff access</Text>
      <Text style={styles.body}>
        Create an account. Another staff member will approve it before you can
        log in.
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
        placeholder="Password (at least 6 characters)"
        accessibilityLabel="Password"
        secureTextEntry
        autoComplete="new-password"
      />

      {isSending ? (
        <ActivityIndicator size="large" />
      ) : (
        // Supabase requires passwords of at least 6 characters
        <Button
          title="Apply"
          onPress={apply}
          disabled={!email || password.length < 6}
        />
      )}
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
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
