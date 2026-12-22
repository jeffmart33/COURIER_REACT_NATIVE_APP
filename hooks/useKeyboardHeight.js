import { useEffect, useState } from "react";
import { Keyboard, Platform } from "react-native";

export default function useKeyboardHeight() {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const ios = Platform.OS === "ios";

    const shown = Keyboard.addListener(ios ? "keyboardWillShow" : "keyboardDidShow", (e) =>
      setHeight(e.endCoordinates?.height || 0)
    );
    const hidden = Keyboard.addListener(ios ? "keyboardWillHide" : "keyboardDidHide", () =>
      setHeight(0)
    );

    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);

  return height;
}
