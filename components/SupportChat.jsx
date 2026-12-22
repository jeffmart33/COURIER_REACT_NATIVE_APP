import React, { useCallback, useRef, useState } from "react";
import { ActivityIndicator, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import useKeyboardHeight from "../hooks/useKeyboardHeight";
import usePolling from "../hooks/usePolling";
import { chatError, loadChat, sendChat } from "../services/supportChat";

const time = (value) => new Date(value).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

const merge = (old, fresh) => {
  const known = new Set(old.map((m) => m.id));

  return [...old, ...fresh.filter((m) => !known.has(m.id))].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
};

export default function SupportChat({ profileData, bottomSpace = 0 }) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const list = useRef(null);
  const lastAt = useRef("");
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardHeight();
  const covered = Platform.OS === "ios" ? keyboard - insets.bottom : keyboard;

  const load = useCallback(async (active = () => true) => {
    try {
      const fresh = await loadChat(lastAt.current);

      if (!active()) return;

      if (fresh.length) {
        lastAt.current = fresh[fresh.length - 1].created_at;
        setMessages((old) => merge(old, fresh));
      }

      setLoadError("");
    } catch (error) {
      if (active()) setLoadError(chatError(error, "Could not load the chat. Check your connection."));
    } finally {
      if (active()) setLoading(false);
    }
  }, []);

  usePolling(load, 5000);

  const retry = () => {
    setLoading(true);
    load();
  };

  const send = async () => {
    const message = text.trim();

    if (!message || sending) return;

    setSending(true);
    setSendError("");

    try {
      const sent = await sendChat(message, profileData);

      setText("");
      setMessages((old) => merge(old, [sent]));
    } catch (error) {
      setSendError(chatError(error, "Your message was not sent. Please try again."));
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={[styles.screen, { paddingBottom: Math.max(bottomSpace - insets.bottom, covered, 0) }]} testID="support-chat">
      <Text style={styles.title}>Support chat</Text>

      <ScrollView
        ref={list}
        style={styles.messages}
        contentContainerStyle={styles.messagesContent}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
        onLayout={() => list.current?.scrollToEnd({ animated: false })}
      >
        {loading && !messages.length ? <ActivityIndicator color="#f97316" style={styles.center} /> : null}

        {!loading && !loadError && !messages.length ? (
          <Text style={styles.empty}>Hi. How can we help you today?</Text>
        ) : null}

        {messages.map((m) => {
          const mine = m.sender === "customer";

          return (
            <View key={m.id} style={[styles.bubble, mine ? styles.mine : styles.theirs]} testID={mine ? "chat-mine" : "chat-support"}>
              <Text style={[styles.body, mine && styles.mineText]}>{m.body}</Text>
              <Text style={[styles.time, mine && styles.mineTime]}>
                {mine ? "" : "Hooks Support · "}
                {time(m.created_at)}
              </Text>
            </View>
          );
        })}
      </ScrollView>

      {loadError ? (
        <View style={styles.errorRow} testID="chat-load-error">
          <Text style={styles.error}>{loadError}</Text>
          <TouchableOpacity onPress={retry} testID="chat-retry">
            <Text style={styles.retry}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {sendError ? (
        <View style={styles.errorRow} testID="chat-send-error">
          <Text style={styles.error}>{sendError}</Text>
          <TouchableOpacity onPress={send} disabled={sending} testID="chat-send-retry">
            <Text style={styles.retry}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          maxLength={2000}
          multiline
          placeholder="Write a message"
          placeholderTextColor="#9ca3af"
          testID="chat-input"
        />
        <TouchableOpacity
          style={[styles.send, (!text.trim() || sending) && styles.sendOff]}
          disabled={!text.trim() || sending}
          onPress={send}
          testID="chat-send"
        >
          {sending ? <ActivityIndicator color="#fff" /> : <Text style={styles.sendText}>Send</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  title: { fontSize: 22, fontWeight: "800", color: "#111827", paddingHorizontal: 20, paddingTop: 20, paddingBottom: 12 },
  messages: { flex: 1 },
  messagesContent: { paddingHorizontal: 20, paddingBottom: 12 },
  center: { marginTop: 30 },
  empty: { color: "#6b7280", textAlign: "center", marginTop: 30 },
  bubble: { maxWidth: "82%", borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12, marginBottom: 8 },
  mine: { backgroundColor: "#f97316", alignSelf: "flex-end" },
  theirs: { backgroundColor: "#fff", borderWidth: 1, borderColor: "#e5e7eb", alignSelf: "flex-start" },
  body: { color: "#111827", fontSize: 15 },
  mineText: { color: "#fff" },
  time: { color: "#6b7280", fontSize: 11, marginTop: 4 },
  mineTime: { color: "#ffedd5" },
  errorRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingVertical: 8 },
  error: { color: "#dc2626", flex: 1, marginRight: 12 },
  retry: { color: "#ea580c", fontWeight: "700" },
  inputRow: { flexDirection: "row", alignItems: "flex-end", paddingHorizontal: 16, paddingVertical: 10, backgroundColor: "#fff", borderTopWidth: 1, borderTopColor: "#e5e7eb" },
  input: { flex: 1, maxHeight: 110, minHeight: 46, borderWidth: 1, borderColor: "#e5e7eb", borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: "#111827", backgroundColor: "#fff" },
  send: { height: 46, minWidth: 74, marginLeft: 10, borderRadius: 14, backgroundColor: "#f97316", alignItems: "center", justifyContent: "center" },
  sendOff: { opacity: 0.5 },
  sendText: { color: "#fff", fontWeight: "700", fontSize: 16 },
});
