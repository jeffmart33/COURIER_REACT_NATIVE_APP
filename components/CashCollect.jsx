import React, { useState } from "react";
import { ActivityIndicator, Image, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import AsyncStorage from "@react-native-async-storage/async-storage";

import API from "../services/api";

export const isCashOrder = (order) => String(order?.metadata?.payment_method || "").toLowerCase() === "pay_on_delivery";

export default function CashCollect({ order, onDone }) {
  const total = Number(order?.metadata?.total || 0);
  const [amount, setAmount] = useState(total ? String(total) : "");
  const [photo, setPhoto] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const done = order?.cash?.collectedAt;

  if (done) {
    return (
      <View style={styles.box} testID="cash-done">
        <Text style={styles.doneText}>✔ Cash ₦{Number(order.cash.amount || 0).toLocaleString()} recorded</Text>
      </View>
    );
  }

  const takePhoto = async () => {
    const allowed = await ImagePicker.requestCameraPermissionsAsync();
    if (!allowed.granted) {
      setError("Allow the camera to take a photo of the cash.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], allowsEditing: false, quality: 0.7 });
    if (!result.canceled && result.assets?.[0]) {
      setPhoto(result.assets[0]);
      setError("");
    }
  };

  const send = async () => {
    if (!Number(amount)) {
      setError("Enter the cash amount you collected.");
      return;
    }
    if (!photo) {
      setError("Take a photo of the cash or the receipt.");
      return;
    }
    try {
      setSending(true);
      setError("");
      const token = await AsyncStorage.getItem("courierToken");
      const form = new FormData();
      form.append("amount", String(Number(amount)));
      form.append("photo", { uri: photo.uri, name: "cash.jpg", type: photo.mimeType || "image/jpeg" });
      const res = await API.post(`/api/orders/${order._id}/cash`, form, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "multipart/form-data" },
        timeout: 60000,
      });
      onDone?.(res.data?.cash);
    } catch (e) {
      setError(e?.response?.data?.message || "Could not send. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={styles.box} testID="cash-collect">
      <Text style={styles.title}>Collect cash ₦{total.toLocaleString()}</Text>
      <Text style={styles.hint}>The customer pays on delivery. Enter the amount you collected and take a photo of the cash or the receipt.</Text>
      <TextInput
        value={amount}
        onChangeText={(v) => setAmount(v.replace(/[^\d.]/g, ""))}
        keyboardType="numeric"
        placeholder="Cash amount"
        placeholderTextColor="#94a3b8"
        accessibilityLabel="Cash amount"
        style={styles.input}
      />
      {photo ? <Image source={{ uri: photo.uri }} style={styles.preview} /> : null}
      <TouchableOpacity style={styles.photoButton} onPress={takePhoto}>
        <Text style={styles.photoButtonText}>{photo ? "Take the photo again" : "📷 Take photo of cash"}</Text>
      </TouchableOpacity>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <TouchableOpacity style={[styles.sendButton, sending && { opacity: 0.6 }]} disabled={sending} onPress={send}>
        {sending ? <ActivityIndicator color="#fff" /> : <Text style={styles.sendButtonText}>Confirm cash collected</Text>}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginTop: 12, padding: 12, borderRadius: 12, backgroundColor: "#FFF7ED", borderWidth: 1, borderColor: "#FDBA74" },
  title: { fontSize: 16, fontWeight: "800", color: "#9A3412" },
  hint: { marginTop: 4, color: "#7C2D12" },
  input: { marginTop: 10, borderWidth: 1, borderColor: "#FDBA74", borderRadius: 10, padding: 10, backgroundColor: "#fff", color: "#111827" },
  preview: { marginTop: 10, width: "100%", height: 160, borderRadius: 10 },
  photoButton: { marginTop: 10, padding: 10, borderRadius: 10, backgroundColor: "#fff", borderWidth: 1, borderColor: "#F97316", alignItems: "center" },
  photoButtonText: { color: "#C2410C", fontWeight: "700" },
  error: { marginTop: 8, color: "#DC2626" },
  sendButton: { marginTop: 10, padding: 12, borderRadius: 10, backgroundColor: "#F97316", alignItems: "center" },
  sendButtonText: { color: "#fff", fontWeight: "800" },
  doneText: { color: "#15803D", fontWeight: "800" },
});
