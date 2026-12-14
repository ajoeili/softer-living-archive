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
import { supabase } from "../lib/supabase";

export default function ScanScreen({ navigation }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [isChecking, setIsChecking] = useState(false);
  const [manualCode, setManualCode] = useState("");

  async function handleCode(code) {
    // The scanner fires many times per second, so ignore new scans while one is being checked
    if (isChecking) return;
    setIsChecking(true);

    const { data, error } = await supabase.rpc("check_in", { p_code: code });

    if (error) {
      Alert.alert(
        "No connection",
        "Check your internet connection and try again.",
        [{ text: "OK", onPress: () => setIsChecking(false) }],
      );
      return;
    }

    if (data.length === 0) {
      Alert.alert("Unknown code", "We couldn't find an event with that code.", [
        { text: "OK", onPress: () => setIsChecking(false) },
      ]);
      return;
    }

    const event = data[0];
    navigation.replace("Survey", { eventId: event.id, eventName: event.name });
  }

  // Permission is still loading
  if (!permission) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {permission.granted ? (
        <CameraView
          style={styles.camera}
          barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
          onBarcodeScanned={
            isChecking ? undefined : ({ data }) => handleCode(data)
          }
        />
      ) : (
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
        autoCapitalize="characters"
        autoCorrect={false}
      />
      <Button
        title={isChecking ? "Checking…" : "Check in"}
        onPress={() => handleCode(manualCode)}
        disabled={isChecking || manualCode.trim() === ""}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 16 },
  camera: { height: 300, borderRadius: 12, overflow: "hidden" },
  permissionBox: { gap: 12, paddingVertical: 24 },
  text: { fontSize: 16 },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    fontSize: 18,
  },
});
