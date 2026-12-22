import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";

const CHAT = axios.create({
  baseURL: "https://api.hooksfoodapp.com",
  timeout: 15000,
});

const savedCourier = async () => {
  try {
    return JSON.parse(await AsyncStorage.getItem("courierUser")) || {};
  } catch {
    return {};
  }
};

const tokenKey = async () => {
  const id = (await AsyncStorage.getItem("courierId")) || (await savedCourier()).id;

  if (!id) throw new Error("Please log in again to use the support chat.");

  return `courierChatToken:${id}`;
};

const savedToken = async () => AsyncStorage.getItem(await tokenKey());

const createToken = async () => {
  const bytes = await Crypto.getRandomBytesAsync(32);
  const token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

  await AsyncStorage.setItem(await tokenKey(), token);

  return token;
};

const headers = (token) => ({ "X-Chat-Token": token });

export const chatError = (error, fallback) => {
  const detail = error?.response?.data?.detail;

  return typeof detail === "string" ? detail : fallback;
};

export const loadChat = async (after) => {
  const token = await savedToken();

  if (!token) return [];

  const { data } = await CHAT.get("/support/chat", {
    headers: headers(token),
    params: after ? { after } : undefined,
  });

  return data?.messages || [];
};

export const loadUnread = async () => {
  const token = await savedToken();

  if (!token) return 0;

  const { data } = await CHAT.get("/support/chat/unread", { headers: headers(token) });

  return data?.unread || 0;
};

export const sendChat = async (message, profileData) => {
  const token = (await savedToken()) || (await createToken());
  const saved = await savedCourier();
  const fullName = String(profileData?.fullName || saved.fullName || "").trim().slice(0, 110);

  const { data } = await CHAT.post(
    "/support/chat",
    {
      message,
      name: `${fullName} (Rider)`.trim(),
      email: profileData?.email || saved.email || undefined,
    },
    { headers: headers(token) }
  );

  return data.message;
};
