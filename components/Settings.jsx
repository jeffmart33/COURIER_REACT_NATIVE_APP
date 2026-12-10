import React from "react";
import { Alert, Linking, StyleSheet, Text, TouchableOpacity, View } from "react-native";

const SUPPORT_EMAIL = "support@hooksfoodapp.com";

export default function Settings({ handleLogout, openDocument, profileData }) {
  const confirmLogout = () =>
    Alert.alert("Log out?", "You will need to sign in again to take orders.", [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", style: "destructive", onPress: handleLogout },
    ]);

  const requestDeletion = () => {
    const subject = encodeURIComponent("Delete my Hooks courier account");
    const body = encodeURIComponent(`Please delete my courier account.\n\nName: ${profileData?.fullName || ""}\nEmail: ${profileData?.email || ""}\nPhone: ${profileData?.phone || ""}`);

    Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`).catch(() =>
      Alert.alert("Request account deletion", `Send an email to ${SUPPORT_EMAIL} and Hooks will delete your account.`)
    );
  };

  return (
    <View style={styles.screen} testID="settings">
      <Text style={styles.title}>Settings</Text>

      <TouchableOpacity style={styles.row} onPress={() => openDocument("terms")} testID="settings-terms">
        <Text style={styles.rowText}>Terms and conditions</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.row} onPress={() => openDocument("privacy")} testID="settings-privacy">
        <Text style={styles.rowText}>Privacy policy</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.row} onPress={() => openDocument("agreement")} testID="settings-agreement">
        <Text style={styles.rowText}>Agreement</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.row} onPress={confirmLogout} testID="settings-logout">
        <Text style={styles.rowText}>Log out</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.small} onPress={requestDeletion} testID="settings-delete-request">
        <Text style={styles.smallText}>Request account deletion</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 20 },
  title: { fontSize: 22, fontWeight: "800", color: "#111827", marginBottom: 16 },
  row: { backgroundColor: "#fff", borderRadius: 14, paddingVertical: 16, paddingHorizontal: 16, marginBottom: 10, borderWidth: 1, borderColor: "#e5e7eb" },
  rowText: { fontSize: 15, color: "#111827", fontWeight: "600" },
  small: { marginTop: 24, alignItems: "center" },
  smallText: { fontSize: 12, color: "#9ca3af", textDecorationLine: "underline" },
});
