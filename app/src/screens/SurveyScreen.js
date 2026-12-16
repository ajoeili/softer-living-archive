// Survey screen: one question at a time, then all answers are sent together.
// The sending is designed so it can safely be retried if the connection drops.

import { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Alert,
  Button,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { supabase } from "../lib/supabase";

// The words on the five buttons. The database only stores the number 1–5.
const SCALES = {
  extent: ["Not at all", "A little", "Somewhat", "Quite a bit", "Very much"],
  likelihood: [
    "Not at all likely",
    "Slightly likely",
    "Somewhat likely",
    "Very likely",
    "Extremely likely",
  ],
};

export default function SurveyScreen({ route, navigation }) {
  const { eventId, eventName } = route.params;

  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({}); // e.g. { 1: { rating: 4 }, 3: { comment: "…" } }
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isScreenReaderOn, setIsScreenReaderOn] = useState(false);
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();

  useEffect(() => {
    navigation.setOptions({ title: eventName });

    async function loadQuestions() {
      const { data, error } = await supabase
        .from("questions")
        .select("*")
        .order("display_order");

      if (error) {
        setLoadError(
          "We couldn't load the survey questions. Check your connection and try again.",
        );
      } else {
        setQuestions(data);
      }
      setIsLoading(false);
    }
    loadQuestions();
  }, []);

  // Turn off auto-advance for screen reader users, so the screen doesn't change unexpectedly
  useEffect(() => {
    AccessibilityInfo.isScreenReaderEnabled().then(setIsScreenReaderOn);
    const subscription = AccessibilityInfo.addEventListener(
      "screenReaderChanged",
      setIsScreenReaderOn,
    );
    return () => subscription.remove();
  }, []);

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
        <Text style={styles.body}>{loadError}</Text>
      </View>
    );
  }

  const question = questions[currentIndex];
  const answer = answers[question.id] ?? {};
  const isLast = currentIndex === questions.length - 1;
  const hasAnswer =
    question.kind === "text"
      ? (answer.comment ?? "").trim() !== ""
      : answer.rating != null;
  const canContinue = !question.required || hasAnswer; // optional questions can be skipped

  // Create a new object instead of changing the old one, so React notices the change
  function updateAnswer(changes) {
    setAnswers((previous) => ({
      ...previous,
      [question.id]: { ...previous[question.id], ...changes },
    }));
  }

  function goNext() {
    if (isLast) {
      handleSubmit();
    } else {
      setCurrentIndex(currentIndex + 1);
    }
  }

  function goBack() {
    setCurrentIndex(currentIndex - 1);
  }

  // Supabase has no offline queue like Firebase, and a failed request might still have reached
  // the server. So every step below is safe to repeat: retrying never creates duplicates.

  async function getOrCreateResponse() {
    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session.user.id;

    // 1. Do I already have a response for this event? (e.g. from an earlier, failed attempt)
    const { data: existing, error: readError } = await supabase
      .from("responses")
      .select("id, completed")
      .eq("event_id", eventId)
      .eq("user_id", userId)
      .maybeSingle();
    if (readError) throw readError;
    if (existing) return existing;

    // 2. If not, create it. The database fills in user_id and sets completed = false.
    const { data: created, error: insertError } = await supabase
      .from("responses")
      .insert({ event_id: eventId })
      .select("id, completed")
      .single();
    if (insertError) throw insertError;
    return created;
  }

  async function handleSubmit() {
    if (isSubmitting) return; // no double submit on double tap
    setIsSubmitting(true);

    try {
      const response = await getOrCreateResponse();

      if (!response.completed) {
        // 3. Add all answers in one call. Skipped questions get no row at all.
        const rows = Object.entries(answers)
          .map(([questionId, a]) => ({
            response_id: response.id,
            question_id: Number(questionId),
            rating: a.rating ?? null,
            comment: a.comment?.trim() || null,
          }))
          .filter((row) => row.rating !== null || row.comment !== null);

        // upsert + ignoreDuplicates: answers already saved by an earlier attempt are skipped
        const { error: answersError } = await supabase
          .from("answers")
          .upsert(rows, {
            onConflict: "response_id,question_id",
            ignoreDuplicates: true,
          });
        if (answersError) throw answersError;

        // 4. Mark the response as complete. Only completed responses count in the results.
        const { error: completeError } = await supabase
          .from("responses")
          .update({ completed: true })
          .eq("id", response.id);
        if (completeError) throw completeError;
      }

      navigation.replace("Thanks", { eventId, eventName });
    } catch (error) {
      // The answers stay in state, so the participant can simply tap Submit again
      Alert.alert(
        "Couldn't send your answers",
        "Your answers are still here. Check your connection and tap Submit again.",
      );
      setIsSubmitting(false);
    }
  }

  let nextTitle = "Next";
  if (isLast) nextTitle = isSubmitting ? "Sending…" : "Submit";
  else if (!hasAnswer) nextTitle = "Skip";

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior="padding"
      keyboardVerticalOffset={headerHeight}
    >
      {/* Progress */}
      <Text style={styles.progressText}>
        Question {currentIndex + 1} of {questions.length}
      </Text>
      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            { width: `${((currentIndex + 1) / questions.length) * 100}%` },
          ]}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {/* Shown before the first question, where people decide how honest to be */}
        {currentIndex === 0 && (
          <Text style={styles.privacy}>
            Your answers are anonymous. We never ask for your name, and SOFTER
            staff only see results as totals and comments, never who said what.
          </Text>
        )}
        <Text style={styles.category}>{question.category}</Text>
        <Text style={styles.question}>{question.question_text}</Text>

        {question.kind === "text" ? (
          <TextInput
            style={styles.textInput}
            value={answer.comment ?? ""}
            onChangeText={(text) => updateAnswer({ comment: text })}
            placeholder="Optional - write as much or as little as you like"
            accessibilityLabel={question.question_text}
            multiline
            maxLength={2000}
          />
        ) : (
          <View style={styles.options}>
            {SCALES[question.kind].map((label, index) => {
              const value = index + 1;
              const isSelected = answer.rating === value;
              return (
                <Pressable
                  key={value}
                  style={[styles.option, isSelected && styles.optionSelected]}
                  onPress={() => {
                    updateAnswer({ rating: value });

                    // Auto-advance after a short pause, so the choice is visible first.
                    // indexAtTap: only move on if we're still on the same question
                    // (protects against double taps and pressing Back in the meantime).
                    if (!isLast && !isScreenReaderOn) {
                      const indexAtTap = currentIndex;
                      setTimeout(() => {
                        setCurrentIndex((index) =>
                          index === indexAtTap ? index + 1 : index,
                        );
                      }, 300);
                    }
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                >
                  <Text
                    style={[
                      styles.optionText,
                      isSelected && styles.optionTextSelected,
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Navigation, with room for the phone's home indicator / navigation bar */}
      <View style={[styles.buttons, { paddingBottom: insets.bottom + 8 }]}>
        <View style={styles.button}>
          {currentIndex > 0 && <Button title="Back" onPress={goBack} />}
        </View>
        <View style={styles.button}>
          <Button
            title={nextTitle}
            onPress={goNext}
            disabled={!canContinue || isSubmitting}
          />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24 },
  center: {
    flex: 1,
    padding: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  privacy: {
    fontSize: 14,
    color: "#444",
    backgroundColor: "#f2f2f2",
    padding: 12,
    borderRadius: 8,
  },
  body: { fontSize: 16, textAlign: "center" },
  progressText: { fontSize: 14, color: "#666", marginBottom: 6 },
  progressTrack: { height: 6, borderRadius: 3, backgroundColor: "#e5e5e5" },
  progressFill: { height: 6, borderRadius: 3, backgroundColor: "#333" },
  content: { paddingVertical: 24, gap: 16 },
  category: {
    fontSize: 14,
    fontWeight: "600",
    color: "#666",
    textTransform: "uppercase",
  },
  question: { fontSize: 22, fontWeight: "600" },
  options: { gap: 10 },
  option: {
    minHeight: 52,
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#ccc",
  },
  optionSelected: { backgroundColor: "#333", borderColor: "#333" },
  optionText: { fontSize: 17 },
  optionTextSelected: { color: "#fff", fontWeight: "600" },
  textInput: {
    minHeight: 140,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 12,
    padding: 12,
    fontSize: 17,
    textAlignVertical: "top",
  },
  buttons: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 12,
  },
  button: { minWidth: 100 },
});
