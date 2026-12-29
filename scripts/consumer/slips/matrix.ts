// TS2741
import { matrix } from "@priemskiyyy/grant/testing";
import { grant, mine } from "../grant.ts";

matrix({
  grant,
  type: "folder",
  row: mine,
  expect: {
    nobody: { read: "role", delete: "role" },
    viewer: { read: "yes" },
    editor: { read: "yes", delete: "yes" },
  },
});
