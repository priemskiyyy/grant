import { Grant } from "@priemskiyyy/grant";
import type { Adapter } from "@priemskiyyy/grant";
import { http } from "src/http";
import { every } from "src/signals/every";
import { foreground } from "src/signals/foreground";
import { wake } from "src/signals/wake";
import { resources } from "src/stories/desk.fixture";
import { AppState } from "react-native";
import { expectTypeOf } from "vitest";

// The rules are said once, to the Grant.
export const grant = new Grant({
  resources,
  adapter: http({
    url: (who) => `https://api.example.com/rights/${who}`,
    headers: async () => ({ authorization: "Bearer 1" }),
    listen: [
      wake(),
      every(60_000),
      foreground(AppState),
      ({ who, changed }) => {
        expectTypeOf(who).toEqualTypeOf<string>();
        expectTypeOf(changed).toEqualTypeOf<() => void>();

        return () => {};
      },
    ],
  }),
});

// The same without any function in it, and in a variable of its own, where nothing says which rules are meant.
const adapter = http({ url: "/rights" });

export const own = new Grant({ resources, adapter });

expectTypeOf(adapter).toExtend<Adapter<typeof resources>>();

// @ts-expect-error there is no server without an address
http({ timeout: 1_000 });

// @ts-expect-error a signal says how it stops
http({ url: "/rights", listen: [({ changed }) => changed()] });

// @ts-expect-error a pause is a number
every("1 minute");

// @ts-expect-error React Native hands its `AppState` over, because this package does not know it
foreground();
