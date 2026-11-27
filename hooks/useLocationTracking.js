import {
  useEffect,
  useRef,
} from "react";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";
import API from "../services/api";
import { startBackgroundLocation, stopBackgroundLocation } from "../services/backgroundLocation";
import { askForegroundLocation } from "../services/locationConsent";




const calculateDistance = (
  lat1,
  lng1,
  lat2,
  lng2
) => {
  const R = 6371e3;

  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;

  const Δφ =
    ((lat2 - lat1) * Math.PI) / 180;

  const Δλ =
    ((lng2 - lng1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) ** 2 +
    Math.cos(φ1) *
      Math.cos(φ2) *
      Math.sin(Δλ / 2) ** 2;

  return (
    R *
    2 *
    Math.atan2(
      Math.sqrt(a),
      Math.sqrt(1 - a)
    )
  );
};



const HEARTBEAT_MS = 15000;

const sendPosition = async (coords) => {
  try {
    const token = await AsyncStorage.getItem("courierToken");

    await API.put(
      "/api/courier/location",
      {
        lat: coords.latitude,
        lng: coords.longitude,
        heading: coords.heading ?? 0,
        speed: coords.speed ?? 0,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
  } catch (error) {
    console.log("Location update failed", error?.message);
  }
};

export default function useLocationTracking({
  online,
  setLocation,
  activeOrder,
  orderStage,
  setOrderStage,
}) {

  const arrivalUpdatingRef = useRef(false);
  const activeOrderRef = useRef(activeOrder);
  const orderStageRef = useRef(orderStage);
  const setOrderStageRef = useRef(setOrderStage);
  const setLocationRef = useRef(setLocation);
  const lastFixRef = useRef(null);

  activeOrderRef.current = activeOrder;
  orderStageRef.current = orderStage;
  setOrderStageRef.current = setOrderStage;
  setLocationRef.current = setLocation;

  const hasActiveOrder = Boolean(activeOrder);

  useEffect(() => {
    arrivalUpdatingRef.current = false;
  }, [orderStage, activeOrder?._id]);

  useEffect(() => {
    if (online || hasActiveOrder) startBackgroundLocation();
    else stopBackgroundLocation();
  }, [online, hasActiveOrder]);

  useEffect(() => {
    if (!online && !hasActiveOrder) return;

    let locationSubscription = null;
    let stopped = false;
    let lastSentAt = 0;

    const checkArrival = async (latitude, longitude) => {
      const order = activeOrderRef.current;
      const stage = orderStageRef.current;

      if (!order || arrivalUpdatingRef.current) return;

      let target = null;
      let nextStage = null;
      let nextStatus = null;

      if (stage === "Heading to Restaurant" && order.pickupLocation?.coordinates) {
        const [targetLng, targetLat] = order.pickupLocation.coordinates;
        target = { lat: targetLat, lng: targetLng };
        nextStage = "Arrived at Restaurant";
        nextStatus = "arrived_pickup";
      }

      if (stage === "On the Way" && order.dropoffLocation?.coordinates) {
        const [targetLng, targetLat] = order.dropoffLocation.coordinates;
        target = { lat: targetLat, lng: targetLng };
        nextStage = "Arrived at Customer Address";
        nextStatus = "arrived_delivery";
      }

      if (!target) return;

      const distance = calculateDistance(latitude, longitude, target.lat, target.lng);

      if (distance > 100) return;

      arrivalUpdatingRef.current = true;

      try {
        const token = await AsyncStorage.getItem("courierToken");

        await API.put(
          `/api/orders/${order._id}/status`,
          { status: nextStatus, lat: latitude, lng: longitude },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        setOrderStageRef.current?.(nextStage);
      } catch (error) {
        arrivalUpdatingRef.current = false;
        console.log("Automatic arrival status update failed:", error.response?.data || error.message);
      }
    };

    const applyFix = async (position) => {
      if (stopped || !position?.coords) return;

      const { latitude, longitude, heading, speed, accuracy, altitude } = position.coords;

      lastFixRef.current = position;

      setLocationRef.current?.({
        lat: latitude,
        lng: longitude,
        heading: heading ?? 0,
        speed: speed ?? 0,
        accuracy: accuracy ?? 0,
        altitude: altitude ?? 0,
        timestamp: Date.now(),
      });

      lastSentAt = Date.now();
      await sendPosition(position.coords);
      await checkArrival(latitude, longitude);
    };

    const heartbeat = async () => {
      if (stopped || Date.now() - lastSentAt < HEARTBEAT_MS - 1000) return;

      let position = null;

      try {
        position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      } catch {
        position = null;
      }

      if (!position) {
        try {
          position = await Location.getLastKnownPositionAsync();
        } catch {
          position = null;
        }
      }

      await applyFix(position || lastFixRef.current);
    };

    const startTracking = async () => {
      try {
        const { status } = await askForegroundLocation();

        if (status !== "granted") {
          console.log("Location permission denied");
          return;
        }

        const subscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: HEARTBEAT_MS,
            distanceInterval: 10,
          },
          applyFix
        );

        if (stopped) subscription.remove();
        else locationSubscription = subscription;
      } catch (error) {
        console.log("GPS tracking failed", error);
      }
    };

    startTracking();

    const timer = setInterval(heartbeat, HEARTBEAT_MS);

    return () => {
      stopped = true;
      clearInterval(timer);
      locationSubscription?.remove();
    };
  }, [online, hasActiveOrder]);
}
