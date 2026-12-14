import { Button, StyleSheet, Text, View } from "react-native";

export default function ThanksScreen({ navigation }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Thanks for sharing!</Text>
      <Text style={styles.body}>
        Your feedback helps make SOFTER better. You've also unlocked the photo
        archive.
      </Text>
      <Button
        title="See the photo archive"
        onPress={() => navigation.replace("Archive")}
      />
      <Button title="Back to my events" onPress={() => navigation.popToTop()} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 16, justifyContent: "center" },
  title: { fontSize: 28, fontWeight: "700", textAlign: "center" },
  body: { fontSize: 17, textAlign: "center", marginBottom: 16 },
});
