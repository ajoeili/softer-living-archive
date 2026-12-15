import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Button,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { supabase } from "../lib/supabase";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// No 0/O or 1/I, so the code is easy to read and type
const CODE_CHARACTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateCode() {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += CODE_CHARACTERS[Math.floor(Math.random() * CODE_CHARACTERS.length)];
  }
  return code;
}

// Turns a date into "YYYY-MM-DD" in the phone's local time
function toDateText(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export default function CreateEventScreen({ navigation }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [eventDate, setEventDate] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false); // only used on Android
  const [isSaving, setIsSaving] = useState(false);
  const insets = useSafeAreaInsets();

  async function createEvent() {
    setIsSaving(true);

    const closesAt = new Date(eventDate);
    closesAt.setHours(0, 0, 0, 0); // start of the event day
    closesAt.setDate(closesAt.getDate() + 1 + 3); // end of the day + 72 hours

    // Try a few times in the rare case that the code already exists
    for (let attempt = 0; attempt < 3; attempt++) {
      const { data, error } = await supabase
        .from("events")
        .insert({
          name: name.trim(),
          description: description.trim() || null,
          event_date: toDateText(eventDate),
          code: generateCode(),
          closes_at: closesAt.toISOString(),
        })
        .select("id")
        .single();

      if (!error) {
        navigation.replace("StaffEvent", { eventId: data.id });
        return;
      }
      if (error.code !== "23505") break; // 23505 = unique violation (code already used)
    }

    Alert.alert(
      "Couldn't create the event",
      "Check your connection and try again.",
    );
    setIsSaving(false);
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 100 : 0}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingBottom: insets.bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.label}>Event name</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="e.g. Intro to soldering"
          accessibilityLabel="Event name"
        />

        <Text style={styles.label}>Description (optional)</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          value={description}
          onChangeText={setDescription}
          accessibilityLabel="Description, optional"
          multiline
        />

        <Text style={styles.label}>Date</Text>
        {Platform.OS === "ios" ? (
          <DateTimePicker
            value={eventDate}
            mode="date"
            display="compact"
            onValueChange={(event, selected) => setEventDate(selected)}
            style={styles.datePicker}
          />
        ) : (
          <>
            <Button
              title={eventDate.toLocaleDateString()}
              onPress={() => setShowPicker(true)}
            />
            {showPicker && (
              <DateTimePicker
                value={eventDate}
                mode="date"
                onValueChange={(event, selected) => {
                  setShowPicker(false);
                  setEventDate(selected);
                }}
                onDismiss={() => setShowPicker(false)}
              />
            )}
          </>
        )}
        <View style={styles.submit}>
          {isSaving ? (
            <ActivityIndicator size="large" />
          ) : (
            <Button
              title="Create event"
              onPress={createEvent}
              disabled={!name.trim()}
            />
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { padding: 24, gap: 8 },
  label: { fontSize: 15, fontWeight: "600", marginTop: 8 },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  multiline: { minHeight: 90, textAlignVertical: "top" },
  datePicker: { alignSelf: "flex-start" },
  submit: { marginTop: 24 },
});
