import { seed } from "src/server/seed";

// The database of a test lives in its process and starts empty.
await seed();
