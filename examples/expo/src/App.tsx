import { GrantProvider } from "@priemskiyyy/grant-react";
import { grant } from "src/grant";
import { Screen } from "src/Screen";

export const App = () => (
  <GrantProvider grant={grant}>
    <Screen />
  </GrantProvider>
);
