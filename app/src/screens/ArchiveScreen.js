import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Button,
  FlatList,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { supabase } from "../lib/supabase";

export default function ArchiveScreen({ navigation }) {
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasAccess, setHasAccess] = useState(false);
  const [groups, setGroups] = useState([]);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [isStaff, setIsStaff] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const { width } = useWindowDimensions();
  const thumbnailSize = (width - 16 * 2 - 4 * 2) / 3;

  async function loadArchive() {
    // 1. Has this user unlocked the archive?
    const [responsesResult, staffResult] = await Promise.all([
      supabase
        .from("responses")
        .select("id", { count: "exact", head: true })
        .eq("completed", true),
      supabase.rpc("is_staff"),
    ]);

    if (responsesResult.error || staffResult.error) {
      setLoadError(true);
      setIsLoading(false);
      return;
    }
    setLoadError(false);

    const unlocked =
      (responsesResult.count ?? 0) > 0 || staffResult.data === true;
    setHasAccess(unlocked);
    setIsStaff(staffResult.data === true);

    if (!unlocked) {
      setIsLoading(false);
      return;
    }

    // 2. Get the photos with their event name
    const { data: photos, error: photosError } =
      await supabase.rpc("archive_photos");
    if (photosError) {
      setLoadError(true);
      setIsLoading(false);
      return;
    }

    // 3. Get temporary URLs for the files (the bucket is private)
    const paths = (photos ?? []).map((p) => p.storage_path);
    const { data: urls } = paths.length
      ? await supabase.storage.from("photos").createSignedUrls(paths, 60 * 60)
      : { data: [] };

    // 4. Group the photos by event
    const byEvent = {};
    (photos ?? []).forEach((photo, index) => {
      const key = `${photo.event_name}|${photo.event_date}`;
      if (!byEvent[key]) {
        byEvent[key] = {
          key,
          name: photo.event_name,
          date: photo.event_date,
          photos: [],
        };
      }
      byEvent[key].photos.push({ ...photo, url: urls[index]?.signedUrl });
    });

    setGroups(Object.values(byEvent));
    setIsLoading(false);
  }

  useFocusEffect(
    useCallback(() => {
      loadArchive();
    }, []),
  );

  async function refresh() {
    setIsRefreshing(true);
    await loadArchive();
    setIsRefreshing(false);
  }

  function confirmDelete(photo) {
    Alert.alert(
      "Delete photo?",
      "This will remove the photo from the archive for everyone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deletePhoto(photo),
        },
      ],
    );
  }

  async function deletePhoto(photo) {
    // 1. Delete the row first, so the archive never shows a photo without a file
    const { error: rowError } = await supabase
      .from("photos")
      .delete()
      .eq("id", photo.id);
    if (rowError) {
      Alert.alert(
        "Couldn't delete the photo",
        "Check your connection and try again.",
      );
      return;
    }

    // 2. Then delete the file in Storage
    await supabase.storage.from("photos").remove([photo.storage_path]);

    setSelectedPhoto(null);
    loadArchive();
  }

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (loadError) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>No connection</Text>
        <Text style={styles.body}>
          We couldn't load the archive. Check your connection and try again.
        </Text>
        <Button
          title="Try again"
          onPress={() => {
            setIsLoading(true);
            loadArchive();
          }}
        />
      </View>
    );
  }

  if (!hasAccess) {
    return (
      <View style={styles.center}>
        <Text style={styles.lockIcon}>🔒</Text>
        <Text style={styles.title}>The archive is locked</Text>
        <Text style={styles.body}>
          Answer a survey after a SOFTER event to unlock photos from all events.
        </Text>
        <Button
          title="Scan a QR code"
          onPress={() => navigation.navigate("Scan")}
        />
      </View>
    );
  }

  return (
    <>
      <FlatList
        data={groups}
        keyExtractor={(group) => group.key}
        contentContainerStyle={styles.list}
        refreshing={isRefreshing}
        onRefresh={refresh}
        ListEmptyComponent={
          <Text style={styles.body}>
            No photos yet. Be the first to add one after your next event!
          </Text>
        }
        renderItem={({ item: group }) => (
          <View style={styles.group}>
            <Text style={styles.groupTitle}>{group.name}</Text>
            <Text style={styles.groupDate}>
              {new Date(group.date).toLocaleDateString()}
            </Text>
            <View style={styles.grid}>
              {group.photos.map((photo) => (
                <Pressable
                  key={photo.id}
                  onPress={() => setSelectedPhoto(photo)}
                  accessibilityRole="imagebutton"
                >
                  <Image
                    source={{ uri: photo.url }}
                    style={[
                      styles.thumbnail,
                      { width: thumbnailSize, height: thumbnailSize },
                    ]}
                    accessibilityLabel={photo.caption ?? "Photo from the event"}
                  />
                </Pressable>
              ))}
            </View>
          </View>
        )}
      />

      <Modal
        visible={selectedPhoto !== null}
        animationType="fade"
        onRequestClose={() => setSelectedPhoto(null)}
      >
        <View style={styles.viewer}>
          {selectedPhoto && (
            <>
              <Image
                source={{ uri: selectedPhoto.url }}
                style={styles.fullImage}
                resizeMode="contain"
                accessibilityLabel={
                  selectedPhoto.caption ?? "Photo from the event"
                }
              />
              {selectedPhoto.caption && (
                <Text style={styles.caption}>{selectedPhoto.caption}</Text>
              )}
              <View style={styles.viewerButtons}>
                {(selectedPhoto.is_mine || isStaff) && (
                  <Button
                    title="Delete"
                    color="#d00"
                    onPress={() => confirmDelete(selectedPhoto)}
                  />
                )}
                <Button title="Close" onPress={() => setSelectedPhoto(null)} />
              </View>
            </>
          )}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    padding: 24,
    gap: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  lockIcon: { fontSize: 48 },
  title: { fontSize: 22, fontWeight: "700", textAlign: "center" },
  body: { fontSize: 16, textAlign: "center", color: "#444" },
  list: { padding: 16, gap: 24 },
  group: { gap: 4 },
  groupTitle: { fontSize: 18, fontWeight: "700" },
  groupDate: { fontSize: 14, color: "#666", marginBottom: 8 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
  thumbnail: { borderRadius: 6, backgroundColor: "#eee" },
  viewer: {
    flex: 1,
    backgroundColor: "#000",
    justifyContent: "center",
    padding: 16,
    gap: 16,
  },
  fullImage: { width: "100%", flex: 1 },
  caption: { color: "#fff", fontSize: 17, textAlign: "center" },
  viewerButtons: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingBottom: 32,
  },
});
