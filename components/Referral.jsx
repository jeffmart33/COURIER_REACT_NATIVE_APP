import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
} from "react-native";

import * as Clipboard from "expo-clipboard";

const INVITE_PAGE = "https://hooksfoodapp.com/deliver-and-earn";

const APP_PAGE = "https://hooksfoodapp.com/get-the-app";

function Referral({ profileData }) {
  const referralCode =
    profileData?.referralCode || "";

  const referralLink = referralCode
    ? `${INVITE_PAGE}?ref=${referralCode}`
    : INVITE_PAGE;

  const copyText = async (text) => {
    try {
      await Clipboard.setStringAsync(text);

      Alert.alert(
        "Success",
        "Copied successfully."
      );
    } catch {
      Alert.alert(
        "Error",
        "Unable to copy."
      );
    }
  };

    return (
<ScrollView
  style={styles.container}
  contentContainerStyle={{
    paddingBottom: 100,
  }}
  showsVerticalScrollIndicator={false}
>

      {/* Header */}

      <View style={styles.header}>

        <Text style={styles.headerTitle}>
          🎁 Invite Riders
        </Text>

        <Text style={styles.headerText}>
          Share your link with other riders who want to join Hooks.
        </Text>

      </View>

      <View style={styles.stats}>

        <View style={styles.statCard}>
          <Text style={styles.stat}>
            {profileData?.pendingReferrals || 0}
          </Text>
          <Text style={styles.statLabel}>
            Signed up, no delivery yet
          </Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.greenStat}>
            {profileData?.successfulReferrals || 0}
          </Text>
          <Text style={styles.statLabel}>
            Finished a delivery
          </Text>
        </View>

      </View>

      <View style={styles.card}>

        <Text style={styles.label}>
          Your Code
        </Text>

        <Text style={styles.code}>
          {referralCode || "..."}
        </Text>

        <TouchableOpacity
          accessibilityRole="button"
          style={styles.orangeButton}
          disabled={!referralCode}
          onPress={() => copyText(referralCode)}
        >
          <Text style={styles.buttonText}>
            📋 Copy Code
          </Text>
        </TouchableOpacity>

      </View>

      <View style={styles.card}>

        <Text style={styles.label}>
          Your Invite Link
        </Text>

        <View style={styles.linkBox}>
          <Text selectable>{referralLink}</Text>
        </View>

        <TouchableOpacity
          accessibilityRole="button"
          style={styles.blueButton}
          onPress={() => copyText(referralLink)}
        >
          <Text style={styles.buttonText}>
            🔗 Copy Invite Link
          </Text>
        </TouchableOpacity>

      </View>

      <View style={styles.card}>

        <Text style={styles.label}>
          Get the App
        </Text>

        <View style={styles.linkBox}>
          <Text selectable>{APP_PAGE}</Text>
        </View>

        <TouchableOpacity
          accessibilityRole="button"
          style={styles.blueButton}
          onPress={() => copyText(APP_PAGE)}
        >
          <Text style={styles.buttonText}>
            📱 Copy App Link
          </Text>
        </TouchableOpacity>

      </View>
</ScrollView>
  );
}

const styles = StyleSheet.create({

  container: {
    padding: 18,
  },

  header: {
    backgroundColor: "#f97316",
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
  },

  headerTitle: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "700",
  },

  headerText: {
    color: "#fff",
    marginTop: 10,
  },

  stats: {
    flexDirection: "row",
    marginBottom: 20,
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 18,
    marginBottom: 20,
  },

  statCard: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 18,
    flex: 1,
    marginHorizontal: 4,
    alignItems: "center",
  },

  label: {
    color: "#6b7280",
    marginBottom: 10,
  },

  statLabel: {
    color: "#6b7280",
    marginTop: 6,
    textAlign: "center",
  },

  code: {
    fontSize: 24,
    fontWeight: "700",
    color: "#ea580c",
  },

  stat: {
    fontSize: 28,
    fontWeight: "700",
  },

  greenStat: {
    fontSize: 28,
    fontWeight: "700",
    color: "#16a34a",
  },

  linkBox: {
    backgroundColor: "#f3f4f6",
    borderRadius: 10,
    padding: 12,
    marginVertical: 15,
  },

  orangeButton: {
    marginTop: 20,
    backgroundColor: "#f97316",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
  },

  blueButton: {
    marginTop: 5,
    backgroundColor: "#2563eb",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
  },

  buttonText: {
    color: "#fff",
    fontWeight: "700",
  },

});

export default Referral;
