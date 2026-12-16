// Event screen for staff: the event's QR code (also full screen during the event)
// and the results, which update live as participants submit their surveys.

import { useKeepAwake } from "expo-keep-awake";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Button,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import QRCode from "react-native-qrcode-svg";
import { supabase } from "../lib/supabase";

// Results are hidden below this number, so no one can be identified at small events
const MIN_RESPONSES = 3;

// Shown full screen during the event. useKeepAwake keeps the screen on while this is visible.
// It's a separate component because hooks can't be turned on and off with an if:
// the component only exists while the modal is open, so the screen can sleep again afterwards.
function FullscreenQR({ event, onClose }) {
  useKeepAwake();
  const { width } = useWindowDimensions();

  return (
    <View style={styles.fullscreen}>
      <Text style={styles.fullscreenTitle}>{event.name}</Text>
      <Text style={styles.fullscreenBody}>
        Open the SOFTER app and tap Scan QR code
      </Text>
      {/* The QR code is drawn from the event's code. No image is stored anywhere. */}
      <QRCode value={event.code} size={width * 0.8} />
      {/* The code as text too, for anyone who needs to type it */}
      <Text style={styles.fullscreenCode}>{event.code}</Text>
      <Button title="Close" onPress={onClose} />
    </View>
  );
}

export default function StaffEventScreen({ route, navigation }) {
  const { eventId } = route.params;
  const { width } = useWindowDimensions();

  const [event, setEvent] = useState(null);
  const [showFullscreen, setShowFullscreen] = useState(false);
  const [results, setResults] = useState(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    async function loadEvent() {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("id", eventId)
        .single();
      if (error) {
        setLoadError(true);
        return;
      }
      setEvent(data);
      navigation.setOptions({ title: data?.name ?? "Event" });
    }
    loadEvent();
  }, [eventId]);

  async function loadResults() {
    const [questionsResult, responsesResult, checkInsResult, answersResult] =
      await Promise.all([
        supabase
          .from("questions")
          .select("id, question_text, kind")
          .order("display_order"),
        // head: true only returns the number of rows, not the rows themselves
        supabase
          .from("responses")
          .select("id", { count: "exact", head: true })
          .eq("event_id", eventId)
          .eq("completed", true),
        supabase
          .from("check_ins")
          .select("user_id", { count: "exact", head: true })
          .eq("event_id", eventId),
        // Only answers from completed responses to this event.
        // responses!inner works like an INNER JOIN, so we can filter on the response.
        // No user ids are fetched: staff never see who answered what.
        supabase
          .from("answers")
          .select(
            "question_id, rating, comment, responses!inner(event_id, completed)",
          )
          .eq("responses.event_id", eventId)
          .eq("responses.completed", true),
      ]);

    const answers = answersResult.data ?? [];

    // Summarise each question: an average for ratings, a list of comments for text questions
    const questions = (questionsResult.data ?? []).map((question) => {
      const forQuestion = answers.filter((a) => a.question_id === question.id);

      if (question.kind === "text") {
        const comments = forQuestion
          .map((a) => a.comment)
          .filter(Boolean)
          .sort(() => Math.random() - 0.5); // random order, so you can't tell who answered first
        return { ...question, comments };
      }

      const ratings = forQuestion.map((a) => a.rating).filter((r) => r != null);
      const average = ratings.length
        ? ratings.reduce((sum, r) => sum + r, 0) / ratings.length
        : null;
      return { ...question, average, count: ratings.length };
    });

    setResults({
      responseCount: responsesResult.count ?? 0,
      checkInCount: checkInsResult.count ?? 0,
      questions,
    });
  }

  useEffect(() => {
    loadResults();

    // Realtime: Supabase pushes a message every time a response to this event is updated.
    // We listen for UPDATE, because a response only counts once completed is set to true.
    const channel = supabase
      .channel(`responses-${eventId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "responses",
          filter: `event_id=eq.${eventId}`,
        },
        () => loadResults(),
      )
      .subscribe();

    // Stop listening when the screen closes
    return () => {
      supabase.removeChannel(channel);
    };
  }, [eventId]);

  if (loadError) {
    return (
      <View style={styles.center}>
        <Text style={styles.body}>
          We couldn't load this event. Check your connection and go back to try
          again.
        </Text>
      </View>
    );
  }

  if (!event) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const isOpen = new Date(event.closes_at) > new Date();

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{event.name}</Text>
      <Text style={styles.meta}>
        {new Date(event.event_date).toLocaleDateString()}
      </Text>
      {event.description && (
        <Text style={styles.body}>{event.description}</Text>
      )}
      <Text style={styles.meta}>
        {isOpen
          ? `Open for answers until ${new Date(event.closes_at).toLocaleString()}`
          : "Closed for answers"}
      </Text>

      {/* accessible: the QR code and the text are read out as one element,
          and the code is spelled out letter by letter */}
      <View
        style={styles.qrBox}
        accessible
        accessibilityLabel={`QR code for ${event.name}. Code ${event.code.split("").join(" ")}`}
      >
        <QRCode value={event.code} size={width * 0.6} />
        <Text style={styles.code}>{event.code}</Text>
      </View>

      <Button
        title="Show QR code full screen"
        onPress={() => setShowFullscreen(true)}
      />

      <Text style={styles.sectionTitle}>Results</Text>
      {!results ? (
        <ActivityIndicator />
      ) : (
        <>
          <Text style={styles.meta}>
            {results.checkInCount} checked in · {results.responseCount} answered
          </Text>

          {results.responseCount < MIN_RESPONSES ? (
            <Text style={styles.body}>
              {results.responseCount} of {MIN_RESPONSES} responses needed before
              results are shown. This keeps answers anonymous at small events.
            </Text>
          ) : (
            results.questions.map((question) => (
              <View key={question.id} style={styles.resultCard}>
                <Text style={styles.resultQuestion}>
                  {question.question_text}
                </Text>
                {question.kind === "text" ? (
                  question.comments.length ? (
                    question.comments.map((comment, index) => (
                      <Text key={index} style={styles.comment}>
                        “{comment}”
                      </Text>
                    ))
                  ) : (
                    <Text style={styles.meta}>No comments</Text>
                  )
                ) : (
                  <Text style={styles.average}>
                    {question.average?.toFixed(1) ?? "–"} / 5{"  "}
                    <Text style={styles.meta}>({question.count} answers)</Text>
                  </Text>
                )}
              </View>
            ))
          )}
        </>
      )}

      <Modal
        visible={showFullscreen}
        animationType="slide"
        onRequestClose={() => setShowFullscreen(false)} // Android back button
      >
        <FullscreenQR event={event} onClose={() => setShowFullscreen(false)} />
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  container: { padding: 24, gap: 12 },
  title: { fontSize: 26, fontWeight: "700" },
  meta: { fontSize: 15, color: "#666" },
  body: { fontSize: 16 },
  qrBox: { alignItems: "center", gap: 12, paddingVertical: 16 },
  code: { fontSize: 28, fontWeight: "700", letterSpacing: 4 },
  sectionTitle: { fontSize: 20, fontWeight: "700", marginTop: 16 },
  fullscreen: {
    flex: 1,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 20,
  },
  fullscreenTitle: { fontSize: 28, fontWeight: "700", textAlign: "center" },
  fullscreenBody: { fontSize: 18, textAlign: "center", color: "#444" },
  fullscreenCode: { fontSize: 40, fontWeight: "700", letterSpacing: 6 },
  resultCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#f2f2f2",
    gap: 6,
  },
  resultQuestion: { fontSize: 15, fontWeight: "600" },
  average: { fontSize: 22, fontWeight: "700" },
  comment: { fontSize: 15, fontStyle: "italic" },
});
