import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert } from "react-native";
import * as Location from "expo-location";
import * as ImagePicker from "expo-image-picker";
import API from "../services/api";
import { stageOf } from "../utils/orderStage";

export default function useOrderActions({
  activeOrder,
  orderStage,
  location,
  activeTab,
  setActiveOrder,
  setOrderStage,
  setActiveTab,
  setIncomingOrders,
}) {

const freshPoint = async () => {
  try {
    const fix = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
      new Promise((resolve) => setTimeout(() => resolve(null), 8000)),
    ]);

    if (fix?.coords) {
      return { lat: fix.coords.latitude, lng: fix.coords.longitude, accuracy: fix.coords.accuracy || 0 };
    }
  } catch {
    return location?.timestamp ? { lat: location.lat, lng: location.lng, accuracy: location.accuracy || 0 } : null;
  }

  try {
    const last = await Location.getLastKnownPositionAsync();

    if (last?.coords) {
      return { lat: last.coords.latitude, lng: last.coords.longitude, accuracy: last.coords.accuracy || 0 };
    }
  } catch {
    return null;
  }

  return location?.timestamp ? { lat: location.lat, lng: location.lng, accuracy: location.accuracy || 0 } : null;
};

const askPhotoConfirm = (message) =>
  new Promise((resolve) =>
    Alert.alert(
      "Confirm your arrival",
      message,
      [
        { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
        { text: "Take photo and confirm", onPress: () => resolve(true) },
      ],
      { cancelable: false }
    )
  );

const takeArrivalPhoto = async () => {
  const allowed = await ImagePicker.requestCameraPermissionsAsync();

  if (!allowed.granted) {
    Alert.alert("Camera needed", "Allow the camera to take a photo of the place.");
    return null;
  }

  const result = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], allowsEditing: false, quality: 0.6 });

  return result.canceled ? null : result.assets?.[0] || null;
};

  const refreshStage = async () => {
    try {
      const token = await AsyncStorage.getItem("courierToken");

      const { data } = await API.get("/api/orders/active", {
        headers: { Authorization: `Bearer ${token}` },
      });

      const current = stageOf(data?.status);

      if (!data?._id || !current || current === orderStage) return false;

      setActiveOrder(data);
      setOrderStage(current);

      return true;
    } catch (e) {
      return false;
    }
  };

  const nextStage = async (code) => {
  if (!activeOrder) return;

const flow = [
  "Assigned",
  "Heading to Restaurant",
  "Arrived at Restaurant",
  "Picked Up",
  "On the Way",
  "Arrived at Customer Address",
  "Delivered",
];

const statusMap = {
  Assigned: "accepted",
  "Heading to Restaurant": "en_route_to_pickup",
  "Arrived at Restaurant": "arrived_pickup",
  "Picked Up": "picked_up",
  "On the Way": "in_transit",
  "Arrived at Customer Address": "arrived_delivery",
  Delivered: "delivered",
};

  const index = flow.indexOf(orderStage);

  if (index === -1 || index >= flow.length - 1) {
    return;
  }

  const next = flow[index + 1];

  try {
    const token =
      await AsyncStorage.getItem(
        "courierToken"
      );

    const point = await freshPoint();

    const body = {
      status: statusMap[next],
      ...(point ? { lat: point.lat, lng: point.lng, accuracy: point.accuracy } : {}),
      ...(next === "Delivered" && code ? { deliveryCode: code } : {}),
      ...(next === "Picked Up" && code ? { pickupCode: code } : {}),
    };

    const send = (payload) =>
      API.put(`/api/orders/${activeOrder._id}/status`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

    let response;

    try {
      response = await send(body);
    } catch (error) {
      const code = error.response?.data?.code;

      if (code !== "far_from_location" && code !== "photo_required") throw error;

      const agreed = await askPhotoConfirm(error.response.data.message);

      if (!agreed) return;

      const photo = await takeArrivalPhoto();

      if (!photo) return;

      const form = new FormData();

      Object.entries({ ...body, manual: "true" }).forEach(([key, value]) => form.append(key, String(value)));

      form.append("photo", { uri: photo.uri, name: "arrival.jpg", type: photo.mimeType || "image/jpeg" });

      response = await API.put(`/api/orders/${activeOrder._id}/status`, form, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "multipart/form-data" },
        timeout: 60000,
      });
    }

    const saved = response.data?.order;

    const reached = stageOf(saved?.status) || next;

    setOrderStage(reached);

    if (saved) setActiveOrder(saved);

    if (reached === "Delivered") {
      setActiveOrder(null);
      setOrderStage("Assigned");
      setActiveTab("Home");
    }

  } catch (error) {

    console.log(
      "Status update failed",
      error
    );

    const moved = await refreshStage();

    if (moved) return;

    Alert.alert(
      "Unable to update delivery",
      error.response?.data?.message ||
        "Please try again."
    );
  }
};

  const acceptOrder = async (order) => {
    try {
      const token =
        await AsyncStorage.getItem(
          "courierToken"
        );

      const { data } = await API.put(
        `/api/orders/${order._id}/accept`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setActiveOrder(data.order);

      setOrderStage(stageOf(data.order?.status) || "Assigned");

      setActiveTab("Orders");

      setIncomingOrders((prev) =>
        prev.filter(
          (o) => o._id !== order._id
        )
      );

    } catch (error) {

      if (error.response?.status === 409) {
        setIncomingOrders((prev) =>
          prev.filter(
            (o) => o._id !== order._id
          )
        );
      }

      Alert.alert(
        "Error",
        error.response?.data?.message ??
          "Failed to accept order"
      );

    }
  };

  const rejectOrder = async (order) => {
    try {
      const token =
        await AsyncStorage.getItem(
          "courierToken"
        );

      await API.put(
        `/api/orders/${order._id}/reject`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setIncomingOrders((prev) =>
        prev.filter(
          (o) => o._id !== order._id
        )
      );

      if (activeTab === "Requests") {
        setActiveTab("Home");
      }

    } catch (error) {
      console.log(
        "Reject order failed",
        error
      );
    }
  };

  return {
    nextStage,
    acceptOrder,
    rejectOrder,
  };
}