import AsyncStorage from "@react-native-async-storage/async-storage";

import API from "./api";

const REFRESHED_AT = "courierTokenRefreshedAt";

const REFRESH_EVERY = 12 * 60 * 60 * 1000;

let refreshing = null;

export const savedLoginTarget = async () => {
  const token = await AsyncStorage.getItem("courierToken").catch(() => null);

  if (!token) return "/login";

  try {
    await API.get("/api/courier/profile", {
      headers: { Authorization: `Bearer ${token}` },
      timeout: 8000,
    });

    return "/courierdashboard";
  } catch (error) {
    if (error.response?.status === 401) return "/login";

    return "/courierdashboard";
  }
};

const refresh = async () => {
  const token = await AsyncStorage.getItem("courierToken").catch(() => null);

  if (!token) return false;

  const last = Number(await AsyncStorage.getItem(REFRESHED_AT).catch(() => null)) || 0;

  if (Date.now() - last < REFRESH_EVERY) return false;

  try {
    const { data } = await API.post(
      "/api/auth/refresh",
      {},
      { headers: { Authorization: `Bearer ${token}` } }
    );

    if (!data?.token) return false;

    if ((await AsyncStorage.getItem("courierToken")) !== token) return false;

    await AsyncStorage.setItem("courierToken", data.token);

    await AsyncStorage.setItem(REFRESHED_AT, String(Date.now()));

    return true;
  } catch (error) {
    console.log("Token refresh failed", error?.message);
    return false;
  }
};

export const refreshToken = () => {
  if (!refreshing) {
    refreshing = refresh().finally(() => {
      refreshing = null;
    });
  }

  return refreshing;
};
