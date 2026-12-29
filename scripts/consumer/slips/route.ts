// TS2345
import { needs } from "../app.ts";
import { mine } from "../grant.ts";

needs("folder.fly", () => mine);
