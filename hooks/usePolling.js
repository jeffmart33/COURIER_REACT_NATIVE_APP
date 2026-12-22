import { useEffect } from "react";
import { AppState } from "react-native";

export default function usePolling(run, every, enabled = true) {
  useEffect(() => {
    if (!enabled) return undefined;

    let active = true;
    let timer = null;
    let busy = false;

    const tick = async () => {
      if (busy) return;

      busy = true;
      clearTimeout(timer);

      await run(() => active);

      busy = false;

      if (active && AppState.currentState !== "background") timer = setTimeout(tick, every);
    };

    tick();

    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") tick();
      else clearTimeout(timer);
    });

    return () => {
      active = false;
      clearTimeout(timer);
      sub.remove();
    };
  }, [run, every, enabled]);
}
