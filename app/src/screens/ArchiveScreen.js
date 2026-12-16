// Photo archive: photos from all SOFTER events, grouped by event.
// Unlocked by answering a survey (the "exchange" of the living archive). Staff always have access.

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
  const [selectedIndex, setSelectedIndex] = useState(null); // which photo is open full screen
  const [isStaff, setIsStaff] = useState(false);
  const [loadError, setLoadError] = useState(false);

  // Responsive grid: three photos per row on any screen width
  // (screen width minus the list's padding and the two gaps between photos)
  const { width } = useWindowDimensions();
  const thumbnailSize = (width - 16 * 2 - 4 * 2) / 3;

  // All photos from all events in one list, so you can swipe through them
  const allPhotos = groups.flatMap((group) => group.photos);
  const currentPhoto = selectedIndex !== null ? allPhotos[selectedIndex] : null;

  async function loadArchive() {
    // 1. Has this user unlocked the archive? Checked first, so "locked" and "no photos yet"
    //    are never mixed up. RLS only returns the user's own responses.
    const [responsesResult, staffResult] = await Promise.all([
      supabase
        .from("responses")
        .select("id", { count: "exact", head: true })
        .eq("completed", true),
      supabase.rpc("is_staff"),
    ]);

    // Show an error instead of "locked" when the connection is missing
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

    // 2. Get the photos with their event's name and date.
    //    archive_photos() is a database function, because participants may not read events
    //    they didn't attend. It never returns who uploaded a photo, only whether it's your own.
    const { data: photos, error: photosError } =
      await supabase.rpc("archive_photos");
    if (photosError) {
      setLoadError(true);
      setIsLoading(false);
      return;
    }

    // 3. The bucket is private, so files have no public address.
    //    Supabase gives a temporary address (valid for one hour) only to users allowed to see them.
    const paths = (photos ?? []).map((p) => p.storage_path);
    const { data: urls } = paths.length
      ? await supabase.storage.from("photos").createSignedUrls(paths, 60 * 60)
      : { data: [] };

    // 4. Group the photos by event (they're already sorted by date in the database)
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

  // Reload every time the screen comes into focus, e.g. after adding a photo
  useFocusEffect(
    useCallback(() => {
      loadArchive();
    }, []),
  );

  // Pull down to refresh
  async function refresh() {
    setIsRefreshing(true);
    await loadArchive();
    setIsRefreshing(false);
  }

  function openPhoto(photo) {
    setSelectedIndex(allPhotos.findIndex((p) => p.id === photo.id));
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

  // Own photos can be deleted by their owner, all photos by staff (enforced by RLS)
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

    setSelectedIndex(null);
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

  // Locked: explain how to unlock it, instead of just hiding the archive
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
      {/* One list item per event, each with a grid of its photos */}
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
                  onPress={() => openPhoto(photo)}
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

      {/* Full-screen viewer */}
      <Modal
        visible={selectedIndex !== null}
        animationType="fade"
        onRequestClose={() => setSelectedIndex(null)} // Android back button
      >
        <View style={styles.viewer}>
          {currentPhoto && (
            <>
              {/* Swipe gesture: a horizontal list that stops at exactly one photo per swipe */}
              <FlatList
                data={allPhotos}
                keyExtractor={(photo) => photo.id}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                // Open at the photo that was tapped. getItemLayout tells the list that every
                // photo is one screen wide, so it can jump straight there.
                initialScrollIndex={selectedIndex}
                getItemLayout={(data, index) => ({
                  length: width,
                  offset: width * index,
                  index,
                })}
                // When a swipe ends, work out which photo is showing (distance scrolled / screen width)
                onMomentumScrollEnd={(e) =>
                  setSelectedIndex(
                    Math.round(e.nativeEvent.contentOffset.x / width),
                  )
                }
                renderItem={({ item: photo }) => (
                  <View style={[styles.slide, { width }]}>
                    <Image
                      source={{ uri: photo.url }}
                      style={styles.fullImage}
                      resizeMode="contain"
                      accessibilityLabel={
                        photo.caption ?? "Photo from the event"
                      }
                    />
                  </View>
                )}
              />

              <View style={styles.viewerInfo}>
                <Text style={styles.counter}>
                  {selectedIndex + 1} / {allPhotos.length} ·{" "}
                  {currentPhoto.event_name}
                </Text>
                {currentPhoto.caption && (
                  <Text style={styles.caption}>{currentPhoto.caption}</Text>
                )}
                <View style={styles.viewerButtons}>
                  {/* Only show Delete when the user is allowed to delete */}
                  {(currentPhoto.is_mine || isStaff) && (
                    <Button
                      title="Delete"
                      color="#d00"
                      onPress={() => confirmDelete(currentPhoto)}
                    />
                  )}
                  <Button
                    title="Close"
                    onPress={() => setSelectedIndex(null)}
                  />
                </View>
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
  viewer: { flex: 1, backgroundColor: "#000", paddingTop: 48 },
  slide: { flex: 1, justifyContent: "center", padding: 16 },
  fullImage: { width: "100%", flex: 1 },
  viewerInfo: { padding: 16, gap: 12 },
  counter: { color: "#aaa", fontSize: 14, textAlign: "center" },
  caption: { color: "#fff", fontSize: 17, textAlign: "center" },
  viewerButtons: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingBottom: 32,
  },
});
