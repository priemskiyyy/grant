import { Grant } from "@priemskiyyy/grant";
import { foreground, http } from "@priemskiyyy/grant-http";
import { fetch } from "expo/fetch";
import { AppState } from "react-native";
import { createStream } from "src/createStream";
import { DESK } from "src/desk";
import { readHeaders } from "src/readHeaders";
import { resources } from "src/resources";

/** The rules are the file of the desk itself, and not a copy of it. */
export const grant = new Grant({
  resources,
  adapter: http({
    url: `${DESK}/api/rights`,
    headers: readHeaders,
    listen: [
      createStream({
        url: `${DESK}/api/rights/events`,
        headers: readHeaders,
        fetch,
      }),
      foreground(AppState),
    ],
  }),
});

declare module "@priemskiyyy/grant-react" {
  interface Register {
    grant: typeof grant;
  }
}
