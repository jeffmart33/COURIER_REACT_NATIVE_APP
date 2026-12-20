import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Image, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";

import API from "../services/api";

const STATUS = {
  none: ["Waiting for Hooks to approve your documents", "#6b7280"],
  waiting_upload: ["Please sign and upload the agreement", "#b45309"],
  submitted: ["Submitted. Waiting for Hooks to approve it", "#2563eb"],
  needs_correction: ["Hooks asked for a correction", "#dc2626"],
  approved: ["Approved. You can take deliveries", "#16a34a"],
};

const when = (value) => (value ? new Date(value).toLocaleString() : "");

function Agreement() {
  const [info, setInfo] = useState(null);
  const [pages, setPages] = useState([]);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [token, setToken] = useState("");

  const load = useCallback(async () => {
    try {
      setError("");
      const saved = await AsyncStorage.getItem("courierToken");
      setToken(saved || "");
      const res = await API.get("/api/courier/agreement", { headers: { Authorization: `Bearer ${saved}` } });
      setInfo(res.data);
    } catch {
      setError("Unable to load your agreement.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addPage = async (camera) => {
    if (pages.length >= 5) {
      setError("You can add up to 5 pages.");
      return;
    }
    const pick = camera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
    if (camera) {
      const allowed = await ImagePicker.requestCameraPermissionsAsync();
      if (!allowed.granted) {
        setError("Allow the camera to take a photo of the signed page.");
        return;
      }
    }
    const result = await pick({ mediaTypes: ["images"], allowsEditing: false, quality: 0.8 });
    if (!result.canceled && result.assets?.[0]) {
      setPages((list) => [...list, result.assets[0]].slice(0, 5));
      setError("");
    }
  };

  const submit = async () => {
    if (!pages.length) {
      setError("Add a photo of every signed page first.");
      return;
    }
    try {
      setSending(true);
      setError("");
      const form = new FormData();
      pages.forEach((page, i) => {
        form.append("pages", { uri: page.uri, name: `page-${i + 1}.jpg`, type: page.mimeType || "image/jpeg" });
      });
      const res = await API.post("/api/courier/agreement", form, {
        headers: { Authorization: `Bearer ${await AsyncStorage.getItem("courierToken")}`, "Content-Type": "multipart/form-data" },
        timeout: 60000,
      });
      setInfo(res.data);
      setPages([]);
    } catch (e) {
      setError(e?.response?.data?.message || "Could not send the agreement. Please try again.");
    } finally {
      setSending(false);
    }
  };

  if (!info && !error) {
    return <ActivityIndicator style={{ marginTop: 40 }} color="#f97316" />;
  }

  const [label, color] = STATUS[info?.status] || STATUS.none;

  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <Text style={styles.title}>Hooks Food Courier Agreement</Text>
      <Text style={[styles.status, { color }]} testID="agreement-status">{label}</Text>
      {info?.note ? <Text style={styles.note}>Hooks: {info.note}</Text> : null}
      {info?.submitted_at ? <Text style={styles.meta}>Submitted {when(info.submitted_at)}</Text> : null}
      {info?.reviewed_at ? <Text style={styles.meta}>Reviewed {when(info.reviewed_at)}</Text> : null}

      {info?.status !== "none" ? (
        <View style={styles.card}>
          <Text style={styles.step}>1. Download the agreement, print it, fill it in and sign it.</Text>
          <TouchableOpacity
            style={[styles.button, !info?.template && styles.disabled]}
            disabled={!info?.template}
            onPress={() => Linking.openURL(`${API.defaults.baseURL}/api/agreement/template`)}
          >
            <Text style={styles.buttonText}>{info?.template ? "Download agreement (PDF)" : "Agreement not ready yet"}</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {info?.can_upload ? (
        <View style={styles.card}>
          <Text style={styles.step}>2. Take a clear photo of every signed page, then submit. You cannot change it after you submit.</Text>
          <View style={styles.row}>
            <TouchableOpacity style={styles.secondary} onPress={() => addPage(true)}>
              <Text style={styles.secondaryText}>Take photo</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondary} onPress={() => addPage(false)}>
              <Text style={styles.secondaryText}>Choose photo</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.row}>
            {pages.map((p, i) => (
              <View key={p.uri} style={styles.thumbBox}>
                <Image source={{ uri: p.uri }} style={styles.thumb} />
                <TouchableOpacity onPress={() => setPages((list) => list.filter((_, n) => n !== i))}>
                  <Text style={styles.remove}>Remove</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
          <TouchableOpacity style={[styles.button, (sending || !pages.length) && styles.disabled]} disabled={sending || !pages.length} onPress={submit} testID="agreement-submit">
            <Text style={styles.buttonText}>{sending ? "Sending..." : `Submit signed agreement (${pages.length})`}</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {info?.pages > 0 && !info?.can_upload ? (
        <View style={styles.card}>
          <Text style={styles.step}>Your submitted agreement ({info.pages} {info.pages === 1 ? "page" : "pages"})</Text>
          <View style={styles.row}>
            {Array.from({ length: info.pages }, (_, i) => (
              <Image
                key={i}
                source={{ uri: `${API.defaults.baseURL}/api/courier/agreement/pages/${i}`, headers: { Authorization: `Bearer ${token}` } }}
                style={styles.thumb}
              />
            ))}
          </View>
        </View>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  title: { fontSize: 20, fontWeight: "800", color: "#111827" },
  status: { fontSize: 15, fontWeight: "700" },
  note: { color: "#dc2626" },
  meta: { color: "#6b7280", fontSize: 12 },
  card: { backgroundColor: "#fff", borderRadius: 14, padding: 14, gap: 10, borderWidth: 1, borderColor: "#e5e7eb" },
  step: { color: "#374151" },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  button: { backgroundColor: "#f97316", borderRadius: 12, padding: 14, alignItems: "center" },
  buttonText: { color: "#fff", fontWeight: "700" },
  disabled: { opacity: 0.5 },
  secondary: { borderColor: "#f97316", borderWidth: 1, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14 },
  secondaryText: { color: "#f97316", fontWeight: "700" },
  thumbBox: { alignItems: "center", gap: 4 },
  thumb: { width: 90, height: 120, borderRadius: 8, backgroundColor: "#f3f4f6" },
  remove: { color: "#dc2626", fontSize: 12 },
  error: { color: "#dc2626" },
});

export default Agreement;
