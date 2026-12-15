import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";
import {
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
    // Staff can read all events (RLS)
    const { data } = await supabase
      .from("events")
      .select("id, name, event_date, code, closes_at")
      .order("event_date", { ascending: false });
    setEvents(data ?? []);
  }

  useFocusEffect(
    useCallback(() => {
      loadEvents();
    }, []),
  );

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

      <FlatList
        data={events}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>No events yet.</Text>}
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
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

      <Button title="Log out" onPress={() => supabase.auth.signOut()} />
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
