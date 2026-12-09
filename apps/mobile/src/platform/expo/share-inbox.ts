import {
  getShareExtensionKey,
  parseShareIntent,
  ShareIntentModule,
  type ShareIntent,
} from "expo-share-intent";
import { AppState, Platform } from "react-native";

import type { ShareInbox, SharedItem } from "../ports";

function itemsOf(intent: ShareIntent): SharedItem[] {
  const items: SharedItem[] = [];
  const text = intent.text ?? intent.webUrl;
  if (text?.trim()) items.push({ kind: "text", text: text.trim() });
  for (const file of intent.files ?? []) {
    const uri = file.path.startsWith("file://")
      ? file.path
      : `file://${file.path}`;
    items.push({ kind: "file", file: { uri, type: file.mimeType } });
  }
  return items;
}

/**
 * expo-share-intent on Android. In Expo Go the native module is missing, and on iOS the
 * share extension is not built yet (decision 0038), so there nothing is ever shared in and
 * the rest of the app works as before.
 */
export const expoShareInbox: ShareInbox = {
  listen(received) {
    const module = Platform.OS === "android" ? ShareIntentModule : null;
    if (!module) return () => {};
    const change = module.addListener("onChange", (event) => {
      try {
        const items = itemsOf(parseShareIntent(event.value, {}));
        if (items.length > 0) received(items);
      } catch {
        // Something the module could not read: nothing to offer.
      }
    });
    const ask = () => module.getShareIntent("");
    ask();
    const back = AppState.addEventListener("change", (state) => {
      if (state === "active") ask();
    });
    return () => {
      change.remove();
      back.remove();
    };
  },
  clear() {
    if (Platform.OS === "android") {
      void ShareIntentModule?.clearShareIntent(getShareExtensionKey({}));
    }
  },
};
