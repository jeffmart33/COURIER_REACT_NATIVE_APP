import React, { useEffect, useState } from "react";
import { ActivityIndicator, AppState, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";

import API from "../services/api";

export const loadTerms = async () => {
  const token = await AsyncStorage.getItem("courierToken");

  return (await API.get("/api/courier/terms", { headers: { Authorization: `Bearer ${token}` } })).data;
};

export const useTerms = (deps) => {
  const [terms, setTerms] = useState(null);

  useEffect(() => {
    const load = () => loadTerms().then(setTerms).catch(() => {});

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

  return [terms, setTerms];
};

export default function TermsModal({ terms, onAccepted, onClose }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setMessage("");
  }, [terms?.version]);

  if (!terms?.text) return null;

  const mustAccept = !terms.accepted;

  const accept = async () => {
    setBusy(true);
    setMessage("");

    try {
      const token = await AsyncStorage.getItem("courierToken");
      const res = await API.post("/api/courier/terms/accept", { version: terms.version }, { headers: { Authorization: `Bearer ${token}` } });
      onAccepted(res.data);
    } catch (error) {
      setMessage(error?.response?.data?.message || "Could not save. Please try again.");
      if (error?.response?.status === 409) onAccepted(await loadTerms().catch(() => terms));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => (mustAccept ? null : onClose?.())}>
      <View style={styles.overlay}>
        <View style={styles.card} testID="terms-modal">
          <Text style={styles.title}>Hooks courier terms and conditions</Text>
          {mustAccept ? <Text style={styles.subtitle}>Please read and accept to start taking orders</Text> : null}
          <ScrollView style={styles.body} contentContainerStyle={{ paddingBottom: 8 }}>
            <Text style={styles.text} testID="terms-text">{terms.text}</Text>
          </ScrollView>
          {message ? <Text style={styles.error}>{message}</Text> : null}
          {mustAccept ? (
            <TouchableOpacity testID="terms-accept" style={[styles.button, busy && { opacity: 0.6 }]} disabled={busy} onPress={accept}>
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>I accept</Text>}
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

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", padding: 18 },
  card: { backgroundColor: "#fff", borderRadius: 18, padding: 18, maxHeight: "88%" },
  title: { fontSize: 18, fontWeight: "800", color: "#111827" },
  subtitle: { marginTop: 4, color: "#6b7280" },
  body: { marginTop: 12, marginBottom: 12 },
  text: { color: "#1f2937", fontSize: 14, lineHeight: 21 },
  error: { color: "#dc2626", marginBottom: 8 },
  button: { backgroundColor: "#f97316", borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  buttonText: { color: "#fff", fontWeight: "700", fontSize: 16 },
});
