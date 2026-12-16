// Thank-you screen after a survey has been sent.
// Invites the participant to add a photo: the "exchange" of the living archive
// (you give feedback and a photo, and get access to everyone's photos in return).

import { Button, StyleSheet, Text, View } from "react-native";

export default function ThanksScreen({ route, navigation }) {
  const { eventId } = route.params;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Thanks for sharing!</Text>
      <Text style={styles.body}>
        Your feedback helps make SOFTER better. You've also unlocked the photo
        archive.
      </Text>
      <Button
        title="Add a photo to the archive"
        onPress={() => navigation.navigate("AddPhoto", { eventId })}
      />
      <Button
        title="See the photo archive"
        // replace: "back" from the archive goes to Home, not to this screen
        onPress={() => navigation.replace("Archive")}
      />
      {/* popToTop goes all the way back to the first screen in the stack (Home) */}
      <Button title="Back to my events" onPress={() => navigation.popToTop()} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 16, justifyContent: "center" },
  title: { fontSize: 28, fontWeight: "700", textAlign: "center" },
  body: { fontSize: 17, textAlign: "center", marginBottom: 16 },
});
