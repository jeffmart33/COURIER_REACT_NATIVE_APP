import { useEffect } from "react";
import { AppState } from "react-native";
import { Stack, router } from "expo-router";

import UpdateNotice from "../components/UpdateNotice";
import { whenSignedOut } from "../services/api";
import { refreshToken } from "../services/staySignedIn";

import "../services/backgroundLocation";

whenSignedOut(() => router.replace("/login"));

export default function RootLayout() {
  useEffect(() => {
    refreshToken();

    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") refreshToken();
    });

    return () => sub.remove();
  }, []);

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="courierdashboard" />
      </Stack>
      <UpdateNotice />
    </>
  );
}
