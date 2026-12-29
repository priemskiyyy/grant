import type { Listen } from "@priemskiyyy/grant";

type AppState = {
  addEventListener: (
    type: "change",
    listener: (state: string) => void,
  ) => { remove: () => void };
};

/**
 * Loads again when somebody comes back to the app. In the background a phone stops every timer and closes every connection.
 *
 * @example
 * ```ts
 * import { AppState } from "react-native";
 *
 * http({ url: "https://api.example.com/rights", listen: [foreground(AppState)] });
 * ```
 */
export const foreground =
  (appState: AppState): Listen =>
  ({ changed }) => {
    const listener = appState.addEventListener("change", (state) => {
      if (state === "active") {
        changed();
      }
    });

    return () => listener.remove();
  };
