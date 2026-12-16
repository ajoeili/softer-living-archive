// Home screen for participants: the events you have checked in to, with a status for each.
// Also the starting point for scanning a QR code, the photo archive and staff login.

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

    // Filter on our own user id: staff are allowed to read everyone's rows (RLS),
    // but this list should only show the events this phone has checked in to
    const [checkInsResult, responsesResult] = await Promise.all([
      supabase
        .from("check_ins")
        .select("checked_in_at, events(id, name, event_date, closes_at)") // events(...) joins the event via the foreign key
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

    // Give each event a status: answered, still open, or closed for feedback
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

  // Reload every time the screen comes into focus, e.g. after answering a survey
  useFocusEffect(
    useCallback(() => {
      loadEvents();
    }, []),
  );

  // Logged-in staff go straight to the staff area, everyone else to the login
  async function openStaff() {
    const { data: isStaff } = await supabase.rpc("is_staff");
    navigation.navigate(isStaff ? "StaffHome" : "StaffLogin");
  }

  function renderEvent({ item }) {
    // Only open, unanswered events can be tapped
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
        <Text>{new Date(item.event_date).toLocaleDateString()}</Text>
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
        // Shown when the list is empty: nothing while loading, an error, or a first-time message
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
