// Staff home: all events, plus the way to create events, manage staff and moderate the archive.

import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";
import {
  Alert,
  Button,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { supabase } from "../lib/supabase";

export default function StaffHomeScreen({ navigation }) {
  const [events, setEvents] = useState([]);

  async function loadEvents() {
    // Staff can read all events (RLS), so no filter is needed here
    const { data, error } = await supabase
      .from("events")
      .select("id, name, event_date, code, closes_at")
      .order("event_date", { ascending: false });
    if (error) {
      // Keep the list we already have, but tell the user it may be out of date
      Alert.alert(
        "Couldn't load events",
        "Check your internet connection and try again.",
      );
      return;
    }
    setEvents(data ?? []);
  }

  // Reload every time the screen comes into focus, e.g. after creating an event
  useFocusEffect(
    useCallback(() => {
      loadEvents();
    }, []),
  );

  // Logging out needs a connection. App.js then signs the phone in anonymously again.
  async function logOut() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      Alert.alert(
        "Couldn't log out",
        "Check your internet connection and try again.",
      );
    }
  }

  return (
    <View style={styles.container}>
      <Button
        title="Staff members"
        onPress={() => navigation.navigate("StaffMembers")}
      />
      <Button
        title="Create event"
        onPress={() => navigation.navigate("CreateEvent")}
      />
      {/* The same archive participants see, but staff can delete any photo */}
      <Button
        title="Photo archive"
        onPress={() => navigation.navigate("Archive")}
      />

      <FlatList
        data={events}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>No events yet.</Text>}
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            accessibilityRole="button"
            onPress={() =>
              navigation.navigate("StaffEvent", { eventId: item.id })
            }
          >
            <Text style={styles.name}>{item.name}</Text>
            <Text>
              {new Date(item.event_date).toLocaleDateString()} · Code{" "}
              {item.code}
            </Text>
            <Text style={styles.status}>
              {new Date(item.closes_at) > new Date()
                ? "Open for answers"
                : "Closed"}
            </Text>
          </Pressable>
        )}
      />

      <Button title="Log out" onPress={logOut} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 12 },
  list: { gap: 12, paddingVertical: 12 },
  card: { padding: 16, borderRadius: 12, backgroundColor: "#f2f2f2", gap: 4 },
  name: { fontSize: 18, fontWeight: "600" },
  status: { color: "#666" },
  empty: { textAlign: "center", color: "#666", marginTop: 32 },
});
