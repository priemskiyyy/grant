import { GrantProvider } from "@priemskiyyy/grant-react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { load } from "src/web/api";
import { App } from "src/web/App";
import { grant, realtime } from "src/web/grant";
import "src/web/styles.css";
import { z } from "zod";

const Session = z.object({ person: z.string().nullable() });
const root = document.getElementById("root");
const { person } = await load("/session", Session);

realtime.connect();

if (root !== null) {
  createRoot(root).render(
    <StrictMode>
      <GrantProvider grant={grant}>
        <App first={person} />
      </GrantProvider>
    </StrictMode>,
  );
}

await grant.start({ who: person });
