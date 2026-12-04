import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function GoogleAuthReturn() {
  useEffect(() => {
    const timer = setTimeout(async () => {
      const token = await AsyncStorage.getItem("courierToken");

      router.replace(token ? "/courierdashboard" : "/login");
    }, 8000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.screen}>
      <ActivityIndicator size="large" color="#F97316" />
      <Text style={styles.text}>Signing you in...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    gap: 12,
  },
  text: {
    color: "#374151",
    fontSize: 15,
  },
});
