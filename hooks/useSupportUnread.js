import { useCallback, useState } from "react";

import { loadUnread } from "../services/supportChat";
import usePolling from "./usePolling";

export default function useSupportUnread(chatOpen) {
  const [unread, setUnread] = useState(0);

  const check = useCallback(async (active) => {
    const count = await loadUnread().catch(() => null);

    if (active() && count !== null) setUnread(count);
  }, []);

  usePolling(check, 30000, !chatOpen);

  return chatOpen ? 0 : unread;
}
