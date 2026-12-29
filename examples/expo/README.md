# Grant on a phone

The help desk of `examples/desk` once more, to see on a phone how a role disappears while the app is open. [It was seen](../../docs/verification.md#phones) on an iPhone and on an Android phone.

Start the desk, so that the phone can reach it:

```sh
pnpm install
pnpm build
pnpm dev:example --host
```

Then the app, with the address of your computer and not `localhost`:

```sh
EXPO_PUBLIC_DESK=http://192.168.1.10:5173 pnpm --filter grant-example-expo ios
EXPO_PUBLIC_DESK=http://192.168.1.10:5173 pnpm --filter grant-example-expo android
```

## What to look at

1. On the phone, be `cleo`. She is an agent of Support. "The invoice has no name" is hers, so Reply and Close can be pressed.
2. On the computer, open the desk and be `ada`. Take the role of Cleo in Support away.
3. The buttons on the phone go grey at once, and say who may press them. "Load again" then shows no ticket at all, because the database asks the same rules.
4. Give the role back. The buttons are back, too.
5. Put the app into the background, take the role away again, and open the app. The buttons are grey a moment later.
6. Turn the network of the phone off. The app keeps what it knew. Take the role away on the computer, and turn the network on again: the buttons go grey a few seconds later.

Do not start the desk again in between. Its database lives in its process, so the `revision` of everybody starts over, and the phone does not believe an older one. Sign in as somebody else and back after that.

## What is different on a phone

- A phone has no `EventSource`. `src/createStream.ts` is one, for `listen` of `@priemskiyyy/grant-http`.
- An iPhone says that it is connected only after the first byte. So the desk writes a line as soon as somebody connects, and [your server has to do the same](../../packages/http/README.md#when-it-loads-again).
- `foreground(AppState)` asks again when somebody comes back to the app.
- `src/resources.ts` is missing here on purpose. The rules are the file of the desk, and `tsconfig.json` says where it is.

`pnpm test:phone` bundles this app with Metro for iOS and Android and lets Hermes compile it. That is not a phone.
