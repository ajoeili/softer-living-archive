import { useKeepAwake } from "expo-keep-awake";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Button,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import QRCode from "react-native-qrcode-svg";
import { supabase } from "../lib/supabase";

// Shown full screen during the event. Keeps the screen from going to sleep while it's open.
function FullscreenQR({ event, onClose }) {
  useKeepAwake();
  const { width } = useWindowDimensions();

  return (
    <View style={styles.fullscreen}>
      <Text style={styles.fullscreenTitle}>{event.name}</Text>
      <Text style={styles.fullscreenBody}>
        Scan with the SOFTER app to share your feedback
      </Text>
      <QRCode value={event.code} size={width * 0.8} />
      <Text style={styles.fullscreenCode}>{event.code}</Text>
      <Button title="Close" onPress={onClose} />
    </View>
  );
}

export default function StaffEventScreen({ route, navigation }) {
  const { eventId } = route.params;
  const { width } = useWindowDimensions();

  const [event, setEvent] = useState(null);
  const [showFullscreen, setShowFullscreen] = useState(false);

  useEffect(() => {
    async function loadEvent() {
      const { data } = await supabase
        .from("events")
        .select("*")
        .eq("id", eventId)
        .single();
      setEvent(data);
      navigation.setOptions({ title: data?.name ?? "Event" });
    }
    loadEvent();
  }, [eventId]);

  if (!event) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const isOpen = new Date(event.closes_at) > new Date();

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{event.name}</Text>
      <Text style={styles.meta}>
        {new Date(event.event_date).toLocaleDateString()}
      </Text>
      {event.description && (
        <Text style={styles.body}>{event.description}</Text>
      )}
      <Text style={styles.meta}>
        {isOpen
          ? `Open for answers until ${new Date(event.closes_at).toLocaleString()}`
          : "Closed for answers"}
      </Text>

      <View style={styles.qrBox}>
        <QRCode value={event.code} size={width * 0.6} />
        <Text style={styles.code}>{event.code}</Text>
      </View>

      <Button
        title="Show QR code full screen"
        onPress={() => setShowFullscreen(true)}
      />

      <Text style={styles.sectionTitle}>Results</Text>
      <Text style={styles.body}>Coming next.</Text>

      <Modal
        visible={showFullscreen}
        animationType="slide"
        onRequestClose={() => setShowFullscreen(false)}
      >
        <FullscreenQR event={event} onClose={() => setShowFullscreen(false)} />
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  container: { padding: 24, gap: 12 },
  title: { fontSize: 26, fontWeight: "700" },
  meta: { fontSize: 15, color: "#666" },
  body: { fontSize: 16 },
  qrBox: { alignItems: "center", gap: 12, paddingVertical: 16 },
  code: { fontSize: 28, fontWeight: "700", letterSpacing: 4 },
  sectionTitle: { fontSize: 20, fontWeight: "700", marginTop: 16 },
  fullscreen: {
    flex: 1,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 20,
  },
  fullscreenTitle: { fontSize: 28, fontWeight: "700", textAlign: "center" },
  fullscreenBody: { fontSize: 18, textAlign: "center", color: "#444" },
  fullscreenCode: { fontSize: 40, fontWeight: "700", letterSpacing: 6 },
});
