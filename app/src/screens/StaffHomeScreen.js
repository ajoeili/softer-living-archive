import { Button, StyleSheet, Text, View } from "react-native";
import { supabase } from "../lib/supabase";

export default function StaffHomeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Staff</Text>
      <Text>Events and results will go here.</Text>
      <Button title="Log out" onPress={() => supabase.auth.signOut()} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 16, justifyContent: "center" },
  title: { fontSize: 26, fontWeight: "700" },
});
