// Metro writes the value in here, and only finds it by this exact name.
const address: unknown = process.env.EXPO_PUBLIC_DESK;

/** Where the desk runs, as the phone sees it: the address of your computer, and not `localhost`. */
export const DESK =
  typeof address === "string" ? address : "http://localhost:5173";
