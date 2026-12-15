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

export default function HomeScreen({ navigation }) {
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  async function loadEvents() {
    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session.user.id;

    const [checkInsResult, responsesResult] = await Promise.all([
      supabase
        .from("check_ins")
        .select("checked_in_at, events(id, name, event_date, closes_at)")
        .eq("user_id", userId)
        .order("checked_in_at", { ascending: false }),
      supabase
        .from("responses")
        .select("event_id")
        .eq("user_id", userId)
        .eq("completed", true),
    ]);

    if (checkInsResult.error || responsesResult.error) {
      setLoadError(true);
      setIsLoading(false);
      return;
    }
    setLoadError(false);

    const answeredIds = (responsesResult.data ?? []).map((r) => r.event_id);

    const list = (checkInsResult.data ?? []).map((checkIn) => {
      const event = checkIn.events;
      let status = "open";
      if (answeredIds.includes(event.id)) status = "answered";
      else if (new Date(event.closes_at) < new Date()) status = "closed";
      return { ...event, status };
    });

    setEvents(list);
    setIsLoading(false);
  }

  useFocusEffect(
    useCallback(() => {
      loadEvents();
    }, []),
  );

  async function openStaff() {
    const { data: isStaff } = await supabase.rpc("is_staff");
    navigation.navigate(isStaff ? "StaffHome" : "StaffLogin");
  }

  function renderEvent({ item }) {
    const canAnswer = item.status === "open";
    return (
      <Pressable
        style={styles.card}
        disabled={!canAnswer}
        accessibilityRole="button"
        accessibilityState={{ disabled: !canAnswer }}
        onPress={() =>
          navigation.navigate("Survey", {
            eventId: item.id,
            eventName: item.name,
          })
        }
      >
        <Text style={styles.eventName}>{item.name}</Text>
        <Text>{new Date(item.event_date).toLocaleString()}</Text>
        <Text style={styles.status}>
          {item.status === "answered" && "Answered ✓"}
          {item.status === "open" && "Answer survey →"}
          {item.status === "closed" && "Closed"}
        </Text>
      </Pressable>
    );
  }

  return (
    <View style={styles.container}>
      <Button
        title="Scan QR code"
        onPress={() => navigation.navigate("Scan")}
      />
      <Button
        title="Photo archive"
        onPress={() => navigation.navigate("Archive")}
      />
      <Button title="Staff" onPress={openStaff} />

      <FlatList
        data={events}
        keyExtractor={(item) => item.id}
        renderItem={renderEvent}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          isLoading ? null : loadError ? (
            <View style={styles.errorBox}>
              <Text style={styles.empty}>
                We couldn't load your events. Check your connection.
              </Text>
              <Button title="Try again" onPress={loadEvents} />
            </View>
          ) : (
            <Text style={styles.empty}>
              You haven't checked in to any events yet. Scan the QR code at your
              next SOFTER event to get started!
            </Text>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 12 },
  list: { gap: 12, paddingTop: 12 },
  card: { padding: 16, borderRadius: 12, backgroundColor: "#f2f2f2", gap: 4 },
  eventName: { fontSize: 18, fontWeight: "600" },
  status: { marginTop: 4, fontWeight: "500" },
  empty: { textAlign: "center", color: "#666", marginTop: 32 },
  errorBox: { gap: 12, alignItems: "center", marginTop: 32 },
});
