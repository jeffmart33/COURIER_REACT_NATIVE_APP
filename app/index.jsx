import { useEffect } from "react";
import { ActivityIndicator, Image, StyleSheet, View } from "react-native";
import { router } from "expo-router";

import logo from "../assets/images/courierlog.png";
import { savedLoginTarget } from "../services/staySignedIn";

export default function Index() {
  useEffect(() => {
    let active = true;

    savedLoginTarget().then((target) => {
      if (active) router.replace(target);
    });

    return () => {
      active = false;
    };
  }, []);

  return (
    <View style={styles.screen}>
      <Image source={logo} style={styles.logo} />
      <ActivityIndicator size="large" color="#fff" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f97316",
    gap: 20,
  },
  logo: {
    width: 130,
    height: 130,
    resizeMode: "contain",
  },
});
