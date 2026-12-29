import type { ExpoConfig } from "expo/config";

const config: ExpoConfig = {
  name: "Grant",
  slug: "grant-example",
  version: "0.0.0",
  platforms: ["ios", "android"],
  userInterfaceStyle: "light",
  ios: { bundleIdentifier: "dev.grant.example" },
  android: { package: "dev.grant.example" },
};

export default config;
