# @priemskiyyy/grant-devtools

Why is this button gone? Devtools for [Grant](https://github.com/priemskiyyy/grant): what somebody has and where, the last answers with their reasons, what changed, and the screen as somebody else sees it.

```sh
pnpm add @priemskiyyy/grant-devtools
```

```ts
// src/web/grant.ts
import { Grant } from "@priemskiyyy/grant";
import { createPreview, createRecorder } from "@priemskiyyy/grant-devtools";
import { http } from "@priemskiyyy/grant-http";
import { resources } from "src/resources";

const server = http({ url: "/api/rights" });

const preview = import.meta.env.DEV
  ? createPreview<typeof resources>(server)
  : null;

export const grant = new Grant({
  resources,
  adapter: preview?.adapter ?? server,
});

export const recorder = import.meta.env.DEV
  ? createRecorder({ grant, preview })
  : null;

declare module "@priemskiyyy/grant-react" {
  interface Register {
    grant: typeof grant;
  }
}
```

```tsx
import { GrantDevtools } from "@priemskiyyy/grant-devtools/react";
import { recorder } from "src/web/grant";
import { Screen } from "src/web/Screen";

export const App = () => (
  <>
    <Screen />
    {recorder === null ? null : <GrantDevtools recorder={recorder} />}
  </>
);
```

A small button is in the corner now. Without React, `mountDevtools({ recorder })` puts it there and returns what takes it away. It lives in a shadow root, so your styles and its styles do not meet.

Make the recorder next to your Grant, as above. One that comes later has missed what the first screen asked.

**Keep it out of a release.** With `import.meta.env.DEV`, as above, a bundler leaves all of it out. In React Native it is `__DEV__`.

## See it as somebody else

One button for every role in your rules, one for nobody, and one for yourself. All of your screen follows at once, and every answer that is another one now says what it was:

```text
folder.delete f1  no, needs editor or admin  was yes
```

**This changes the screen only, and it says so.** The preview stands in front of your adapter and swaps the roles in its answer. Your server hears nothing of it: it still knows who you are, and says no to what you may not do. So it is no way in, and it is no test of your server either. For that there are `attack` and `stress` in `@priemskiyyy/grant/testing`.

In your own code it takes every role in every place, checked against your rules:

```ts
import { createPreview } from "@priemskiyyy/grant-devtools";
import { http } from "@priemskiyyy/grant-http";
import type { resources } from "src/resources";

const preview = createPreview<typeof resources>(http({ url: "/api/rights" }));

preview.see({ role: "editor", on: { type: "folder", id: "f1" } });
preview.see(); // somebody without a role
preview.stop();
```

## On a phone, for a bug report or for a coding agent

`describeRecording` says all of it as a text:

```ts
import { describeRecording } from "@priemskiyyy/grant-devtools";
import { recorder } from "src/web/grant";

if (recorder !== null) {
  console.log(describeRecording(recorder.get()));
}
```

```text
ada, revision 3, ready

Roles
  editor everywhere
  Archive (folder.read, folder.fly) on folder f9, until 2026-12-28T10:01:02.000Z, the code does not know folder.fly

Answers
  10:00:01.000Z  folder.delete f1  yes
  10:00:01.000Z  folder.delete f2  no, never locked
  10:00:00.000Z  folder.delete f1  unknown rights  for a guest

Changes
  10:00:02.000Z  given: Archive (folder.read, folder.fly) on folder f9, until 2026-12-28T10:01:02.000Z
  10:00:01.000Z  given: editor everywhere
  10:00:01.000Z  ada is here
```

A screen for developers in React Native:

```tsx
import { describeRecording, type Recorder } from "@priemskiyyy/grant-devtools";
import { useSyncExternalStore } from "react";
import { ScrollView, Text } from "react-native";

export const RightsScreen = ({ recorder }: { recorder: Recorder }) => {
  const recording = useSyncExternalStore(recorder.subscribe, recorder.get);

  return (
    <ScrollView>
      <Text>{describeRecording(recording)}</Text>
    </ScrollView>
  );
};
```

`recorder.get()` is the same as an object, with `roles`, `answers` and `changes`.

## What is in it

- **Ids and no content.** It reads `grant.diagnostics` and `grant.answers`, and neither has a field of your objects.
- **Looking changes nothing.** It asks no question, loads nothing and starts nobody. "Load again" and the preview are the only two things that do.
- **The last 500 answers and changes** stay, and nothing is written to disk but whether the panel was open. `length` is another number.
- An answer is there once for each person, action and object, and moves up when it is another one.

## What was checked

The panel runs in jsdom and in a real Chromium, with React 19.3. A property test plays previews, changes on the server and slow answers in every order, and the screen always ends with what is pretended, or with the truth. **Not checked:** React Native. The recorder and the text use nothing of a browser, and nobody has seen them on a phone yet.
