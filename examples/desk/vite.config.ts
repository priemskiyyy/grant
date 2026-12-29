import { fileURLToPath } from "node:url";
import { getRequestListener } from "@hono/node-server";
import { defineConfig } from "vite";
import type { Plugin } from "vite";
import type { app } from "src/server/app";
import type { seed } from "src/server/seed";

/** The server of this example runs inside of Vite, so there is one thing to start. */
const server: Plugin = {
  name: "desk-server",
  configureServer: async ({ middlewares, ssrLoadModule }) => {
    const { seed: fill }: { seed?: typeof seed } = await ssrLoadModule(
      "/src/server/seed.ts",
    );

    await fill?.();

    const listener = getRequestListener(async (request) => {
      const { app: loaded }: { app?: typeof app } =
        await ssrLoadModule("/src/server/app.ts");

      return loaded?.fetch(request) ?? new Response(null, { status: 500 });
    });

    middlewares.use((request, response, next) => {
      if (request.url?.startsWith("/api/") !== true) {
        next();

        return;
      }

      listener(request, response).catch(next);
    });
  },
};

export default defineConfig({
  plugins: [server],
  resolve: {
    alias: { src: fileURLToPath(new URL("src", import.meta.url)) },
  },
});
