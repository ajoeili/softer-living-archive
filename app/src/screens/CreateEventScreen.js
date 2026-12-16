// Create event (staff): name, description and date.
// The app generates the QR code's 6-character code and works out when the event closes for feedback.

import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Button,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { supabase } from "../lib/supabase";

// No 0/O or 1/I, so the code is easy to read and type
const CODE_CHARACTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateCode() {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += CODE_CHARACTERS[Math.floor(Math.random() * CODE_CHARACTERS.length)];
  }
  return code;
}

// Turns a date into "YYYY-MM-DD" in the phone's local time (the format the database's date type expects)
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

    // Feedback closes 72 hours after the event day ends, not 72 hours after the event was created,
    // so events can be created weeks in advance. Uses the phone's local time (Danish time).
    const closesAt = new Date(eventDate);
    closesAt.setHours(0, 0, 0, 0); // start of the event day
    closesAt.setDate(closesAt.getDate() + 1 + 3); // end of the day + 72 hours

    // The code column is unique in the database. In the rare case the random code already exists,
    // the database rejects it, and we try again with a new code.
    for (let attempt = 0; attempt < 3; attempt++) {
      const { data, error } = await supabase
        .from("events")
        .insert({
          name: name.trim(),
          description: description.trim() || null,
          event_date: toDateText(eventDate),
          code: generateCode(),
          closes_at: closesAt.toISOString(), // stored in UTC
        })
        .select("id")
        .single();

      if (!error) {
        // replace: "back" goes to the event list, not to a filled-in form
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
    <KeyboardAwareScrollView
      contentContainerStyle={[
        styles.container,
        { paddingBottom: insets.bottom + 24 },
      ]}
      keyboardShouldPersistTaps="handled"
      bottomOffset={24}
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

      {/* The date picker works differently on the two platforms:
          iOS shows a small button that opens a calendar, Android opens a dialog we show and hide ourselves */}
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
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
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
