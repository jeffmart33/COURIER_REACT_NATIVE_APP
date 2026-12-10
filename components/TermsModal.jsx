import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, AppState, Linking, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";

import API from "../services/api";

const PRIVACY_URL = "https://hooksfoodapp.com/privacy-policy";

const auth = async () => ({ headers: { Authorization: `Bearer ${await AsyncStorage.getItem("courierToken")}` } });

export const loadDocuments = async () => (await API.get("/api/courier/documents", await auth())).data || [];

export const useDocuments = (deps) => {
  const [docs, setDocs] = useState([]);

  useEffect(() => {
    const load = () => loadDocuments().then(setDocs).catch(() => {});

    load();

    const app = AppState.addEventListener("change", (state) => {
      if (state === "active") load();
    });
    const push = Notifications.addNotificationReceivedListener((n) => {
      if (n?.request?.content?.data?.screen === "terms") load();
    });

    return () => {
      app.remove();
      push.remove();
    };
  }, deps);

  return [docs, setDocs, () => loadDocuments().then(setDocs).catch(() => {})];
};

export default function TermsModal({ doc, step, total, onAccept, onClose }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setMessage("");
  }, [doc?.kind, doc?.version]);

  if (!doc?.text) return null;

  const accept = async () => {
    setBusy(true);
    setMessage("");

    try {
      await onAccept(doc);
    } catch (error) {
      setMessage(error?.response?.data?.message || "Could not save. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => onClose?.()}>
      <View style={styles.overlay}>
        <View style={styles.card} testID="terms-modal">
          <View style={styles.header}>
            {onAccept ? <Text style={styles.step}>{`Step ${step} of ${total}`}</Text> : null}
            <Text style={styles.title}>{doc.title}</Text>
            {onAccept ? (
              <View style={styles.track}>
                <View style={[styles.bar, { width: `${(step / total) * 100}%` }]} />
              </View>
            ) : null}
          </View>
          <ScrollView style={styles.body} contentContainerStyle={{ paddingBottom: 8 }}>
            {onAccept ? <Text style={styles.subtitle}>Please read and accept to keep taking orders with Hooks.</Text> : null}
            <Text style={styles.text} testID="terms-text">{doc.text}</Text>
          </ScrollView>
          {message ? <Text style={styles.error}>{message}</Text> : null}
          {onAccept ? (
            <TouchableOpacity testID="terms-accept" style={[styles.button, busy && { opacity: 0.6 }]} disabled={busy} onPress={accept}>
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>I have read and accept</Text>}
            </TouchableOpacity>
          ) : (
            <TouchableOpacity testID="terms-close" style={styles.button} onPress={onClose}>
              <Text style={styles.buttonText}>Close</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
}

export function CourierDocuments({ deps, reading, onCloseReading }) {
  const [docs, setDocs, reload] = useDocuments(deps);
  const most = useRef(0);
  const queue = docs.filter((d) => d.text && !d.accepted);

  most.current = queue.length ? Math.max(most.current, queue.length) : 0;

  const accept = async (doc) => {
    try {
      await API.post(`/api/courier/documents/${doc.kind}/accept`, { version: doc.version }, await auth());
      setDocs((all) => all.map((d) => (d.kind === doc.kind ? { ...d, accepted: true } : d)));
    } catch (error) {
      if (error?.response?.status === 409) await reload();
      throw error;
    }
  };

  if (queue.length) {
    return <TermsModal doc={queue[0]} step={most.current - queue.length + 1} total={most.current} onAccept={accept} />;
  }

  const open = reading && docs.find((d) => d.kind === reading && d.text);

  if (reading && !open) {
    if (reading === "privacy") Linking.openURL(PRIVACY_URL).catch(() => {});
    setTimeout(() => onCloseReading?.(), 0);
  }

  return open ? <TermsModal doc={open} onClose={onCloseReading} /> : null;
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "center", padding: 18 },
  card: { backgroundColor: "#fff", borderRadius: 22, maxHeight: "88%", overflow: "hidden" },
  header: { backgroundColor: "#f97316", paddingHorizontal: 18, paddingVertical: 16 },
  step: { color: "#ffedd5", fontSize: 12, fontWeight: "700", letterSpacing: 1 },
  title: { marginTop: 4, fontSize: 20, fontWeight: "800", color: "#fff" },
  track: { marginTop: 12, height: 5, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.3)" },
  bar: { height: 5, borderRadius: 3, backgroundColor: "#fff" },
  subtitle: { color: "#6b7280", marginBottom: 10 },
  body: { paddingHorizontal: 18, paddingTop: 14 },
  text: { color: "#1f2937", fontSize: 14, lineHeight: 21 },
  error: { color: "#dc2626", marginHorizontal: 18, marginTop: 8 },
  button: { backgroundColor: "#f97316", borderRadius: 14, paddingVertical: 14, alignItems: "center", margin: 18 },
  buttonText: { color: "#fff", fontWeight: "700", fontSize: 16 },
});
