import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";
import {
  Alert,
  Button,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { supabase } from "../lib/supabase";

export default function StaffMembersScreen() {
  const [members, setMembers] = useState([]);
  const [myUserId, setMyUserId] = useState(null);

  async function loadMembers() {
    const { data: sessionData } = await supabase.auth.getSession();
    setMyUserId(sessionData.session.user.id);

    const { data } = await supabase
      .from("staff")
      .select("user_id, email, approved, created_at")
      .order("created_at");
    setMembers(data ?? []);
  }

  useFocusEffect(
    useCallback(() => {
      loadMembers();
    }, []),
  );

  async function approve(member) {
    await supabase
      .from("staff")
      .update({ approved: true })
      .eq("user_id", member.user_id);
    loadMembers();
  }

  function remove(member, title) {
    Alert.alert(title, `${member.email} will no longer have staff access.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          await supabase.from("staff").delete().eq("user_id", member.user_id);
          loadMembers();
        },
      },
    ]);
  }

  const pending = members.filter((m) => !m.approved);
  const approved = members.filter((m) => m.approved);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.sectionTitle}>Waiting for approval</Text>
      {pending.length === 0 && (
        <Text style={styles.empty}>No new applications.</Text>
      )}
      {pending.map((member) => (
        <View key={member.user_id} style={styles.card}>
          <Text style={styles.email}>{member.email}</Text>
          <View style={styles.row}>
            <Button
              title="Approve"
              accessibilityLabel={`Approve ${member.email}`}
              onPress={() => approve(member)}
            />
            <Button
              title="Decline"
              color="#d00"
              accessibilityLabel={`Decline ${member.email}`}
              onPress={() => remove(member, "Decline application?")}
            />
          </View>
        </View>
      ))}

      <Text style={styles.sectionTitle}>Staff</Text>
      {approved.map((member) => (
        <View key={member.user_id} style={styles.card}>
          <Text style={styles.email}>
            {member.email}
            {member.user_id === myUserId && " (you)"}
          </Text>
          {member.user_id !== myUserId && (
            <Button
              title="Remove"
              color="#d00"
              accessibilityLabel={`Remove ${member.email}`}
              onPress={() => remove(member, "Remove staff member?")}
            />
          )}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 12 },
  sectionTitle: { fontSize: 20, fontWeight: "700", marginTop: 12 },
  empty: { color: "#666" },
  card: { padding: 16, borderRadius: 12, backgroundColor: "#f2f2f2", gap: 8 },
  email: { fontSize: 16, fontWeight: "600" },
  row: { flexDirection: "row", gap: 16 },
});
