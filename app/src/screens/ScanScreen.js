// Scan screen: participants check in to an event by scanning its QR code,
// or by typing the 6-character code if the camera isn't available.

import { CameraView, useCameraPermissions } from "expo-camera";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Button,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { supabase } from "../lib/supabase";

// The camera reports the same QR code many times per second. State updates too slowly
// to stop that, so this plain variable works as a lock that changes instantly.
let isLocked = false;

export default function ScanScreen({ navigation }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [isChecking, setIsChecking] = useState(false);
  const [manualCode, setManualCode] = useState("");

  // Unlock again after a short pause, so the same QR code isn't scanned again right away
  function finishChecking() {
    setTimeout(() => {
      isLocked = false;
      setIsChecking(false);
    }, 1500);
  }

  async function handleCode(code) {
    if (isLocked) return;
    isLocked = true;
    setIsChecking(true);

    // check_in() is a database function: it finds the event by its code and checks the user in.
    // Participants can't read the events table directly, so the codes stay secret.
    const { data, error } = await supabase.rpc("check_in", { p_code: code });

    if (error) {
      Alert.alert(
        "No connection",
        "Check your internet connection and try again.",
        [{ text: "OK", onPress: finishChecking }],
      );
      return;
    }

    if (data.length === 0) {
      Alert.alert("Unknown code", "We couldn't find an event with that code.", [
        { text: "OK", onPress: finishChecking },
      ]);
      return;
    }

    const event = data[0];

    // Catch closed and answered events here, instead of after 14 questions.
    // The lock is reset before leaving the screen, because the variable outlives the screen.

    if (new Date(event.closes_at) < new Date()) {
      isLocked = false;
      Alert.alert(
        "This event is closed",
        "Feedback closes 72 hours after an event. You can still find it under My events.",
        [{ text: "OK", onPress: () => navigation.popToTop() }],
      );
      return;
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const { count } = await supabase
      .from("responses")
      .select("id", { count: "exact", head: true })
      .eq("event_id", event.id)
      .eq("user_id", sessionData.session.user.id)
      .eq("completed", true);

    if (count > 0) {
      isLocked = false;
      Alert.alert(
        "You've already answered",
        "Thanks for your feedback! You can find this event under My events.",
        [{ text: "OK", onPress: () => navigation.popToTop() }],
      );
      return;
    }

    isLocked = false;
    // replace instead of navigate: "back" from the survey goes to Home, not to the camera
    navigation.replace("Survey", { eventId: event.id, eventName: event.name });
  }

  // The camera permission is still being checked
  if (!permission) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <KeyboardAwareScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      bottomOffset={24}
    >
      {permission.granted ? (
        <CameraView
          style={styles.camera}
          barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
          // Turn scanning off while a code is being checked
          onBarcodeScanned={
            isChecking ? undefined : ({ data }) => handleCode(data)
          }
        />
      ) : (
        // Saying no to the camera is not a dead end: the code can still be typed
        <View style={styles.permissionBox}>
          <Text style={styles.text}>
            We use the camera to scan the event's QR code. You can also type the
            code below.
          </Text>
          <Button title="Allow camera" onPress={requestPermission} />
        </View>
      )}

      <Text style={styles.text}>Or enter the code:</Text>
      <TextInput
        style={styles.input}
        value={manualCode}
        onChangeText={setManualCode}
        placeholder="e.g. K7P2QX"
        accessibilityLabel="Event code"
        autoCapitalize="characters"
        autoCorrect={false}
        returnKeyType="go"
        onSubmitEditing={() => manualCode.trim() && handleCode(manualCode)}
      />
      <Button
        title={isChecking ? "Checking…" : "Check in"}
        onPress={() => handleCode(manualCode)}
        disabled={isChecking || manualCode.trim() === ""}
      />
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 16 },
  camera: { height: 300, borderRadius: 12, overflow: "hidden" },
  permissionBox: { gap: 12, paddingVertical: 24 },
  text: { fontSize: 16 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    fontSize: 18,
  },
});
