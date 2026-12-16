import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Button,
  Image,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { File } from "expo-file-system";
import { supabase } from "../lib/supabase";

export default function AddPhotoScreen({ route, navigation }) {
  const { eventId } = route.params;

  const [photo, setPhoto] = useState(null);
  const [caption, setCaption] = useState("");
  const [showConsent, setShowConsent] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedPath, setUploadedPath] = useState(null);

  const pickerOptions = { mediaTypes: ["images"], quality: 0.5 };

  async function takePhoto() {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) {
      Alert.alert(
        "Camera not allowed",
        "You can still choose a photo from your library.",
      );
      return;
    }
    const result = await ImagePicker.launchCameraAsync(pickerOptions);
    if (!result.canceled) setPhoto(result.assets[0]);
  }

  async function chooseFromLibrary() {
    const result = await ImagePicker.launchImageLibraryAsync(pickerOptions);
    if (!result.canceled) setPhoto(result.assets[0]);
  }

  async function uploadPhoto() {
    setShowConsent(false);
    setIsUploading(true);

    try {
      let path = uploadedPath;

      // 1. Upload the file to Storage (skipped if an earlier attempt already did it)
      if (!path) {
        const { data: sessionData } = await supabase.auth.getSession();
        const userId = sessionData.session.user.id;
        path = `${eventId}/${userId}/${Date.now()}.jpg`;

        // Read the image from the phone (works the same on iOS and Android)
        const fileData = await new File(photo.uri).arrayBuffer();
        const { error: uploadError } = await supabase.storage
          .from("photos")
          .upload(path, fileData, {
            contentType: photo.mimeType ?? "image/jpeg",
          });
        if (uploadError) throw uploadError;

        setUploadedPath(path);
      }

      // 2. Save the file name in the database
      const { error: insertError } = await supabase.from("photos").insert({
        event_id: eventId,
        storage_path: path,
        caption: caption.trim() || null,
        consent: true,
      });
      if (insertError) throw insertError;

      navigation.replace("Archive");
    } catch (error) {
      console.log("Upload failed", error);
      Alert.alert(
        "Couldn't upload your photo",
        "Check your connection and try again.",
      );
      setIsUploading(false);
    }
  }

  return (
    <KeyboardAwareScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      bottomOffset={24}
    >
      <Text style={styles.title}>Add your mark to the archive</Text>
      <Text style={styles.body}>
        Share a photo of what you made or worked on today. It will be part of
        SOFTER's living archive.
      </Text>

      {photo ? (
        <>
          <Image
            source={{ uri: photo.uri }}
            style={styles.preview}
            accessibilityLabel="Your chosen photo"
          />
          <TextInput
            style={styles.input}
            value={caption}
            onChangeText={setCaption}
            placeholder="Add a caption (optional)"
            accessibilityLabel="Caption, optional"
            maxLength={200}
          />
          {isUploading ? (
            <ActivityIndicator size="large" />
          ) : (
            <>
              <Button
                title="Add to archive"
                onPress={() => setShowConsent(true)}
              />
              <Button
                title="Choose another photo"
                onPress={() => setPhoto(null)}
              />
            </>
          )}
        </>
      ) : (
        <>
          <Button title="Take a photo" onPress={takePhoto} />
          <Button title="Choose from library" onPress={chooseFromLibrary} />
        </>
      )}
      <Button
        title="Skip"
        onPress={() => navigation.popToTop()}
        disabled={isUploading}
      />

      {/* Consent pop-up */}
      <Modal visible={showConsent} transparent animationType="fade">
        <View style={styles.backdrop}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Before you share</Text>
            <Text style={styles.body}>
              Please confirm that no one can be recognised in this photo, or
              that everyone in it has said yes to sharing it.
              {"\n\n"}
              The photo will be visible to SOFTER community members who have
              answered a survey. You can delete it at any time.
            </Text>
            <Button title="I confirm" onPress={uploadPhoto} />
            <Button title="Cancel" onPress={() => setShowConsent(false)} />
          </View>
        </View>
      </Modal>
    </KeyboardAwareScrollView>
  );
}
const styles = StyleSheet.create({
  container: { padding: 24, gap: 16 },
  title: { fontSize: 24, fontWeight: "700" },
  body: { fontSize: 16, lineHeight: 22 },
  preview: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 12,
    backgroundColor: "#eee",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    padding: 24,
  },
  modal: { backgroundColor: "#fff", borderRadius: 16, padding: 24, gap: 12 },
  modalTitle: { fontSize: 20, fontWeight: "700" },
});
