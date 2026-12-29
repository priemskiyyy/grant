import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import vue from "@vitejs/plugin-vue";
import { playwright } from "@vitest/browser-playwright";
import solid from "vite-plugin-solid";
import { configDefaults, defineConfig } from "vitest/config";
import type { Plugin, TestProjectConfiguration } from "vitest/config";
import type { BrowserConfigOptions } from "vitest/node";

const packages = fileURLToPath(new URL("packages", import.meta.url));

const entries: { [specifier: string]: string } = {
  "@priemskiyyy/grant": path.join(packages, "core/src/index.ts"),
  "@priemskiyyy/grant/mock": path.join(packages, "core/src/mock.ts"),
  "@priemskiyyy/grant/testing": path.join(packages, "core/src/testing.ts"),
  "@priemskiyyy/grant-drizzle": path.join(packages, "drizzle/src/index.ts"),
  "@priemskiyyy/grant-hono": path.join(packages, "hono/src/index.ts"),
  "@priemskiyyy/grant-effect": path.join(packages, "effect/src/index.ts"),
  "@priemskiyyy/grant-cli": path.join(packages, "cli/src/index.ts"),
  "@priemskiyyy/grant-http": path.join(packages, "http/src/index.ts"),
  "@priemskiyyy/grant-simulcast": path.join(packages, "simulcast/src/index.ts"),
  "@priemskiyyy/grant-devtools": path.join(packages, "devtools/src/index.ts"),
  "@priemskiyyy/grant-react": path.join(packages, "react/src/index.ts"),
  "@priemskiyyy/grant-vue": path.join(packages, "vue/src/index.ts"),
  "@priemskiyyy/grant-solid": path.join(packages, "solid/src/index.ts"),
  "@priemskiyyy/grant-svelte": path.join(packages, "svelte/src/index.ts"),
  "@priemskiyyy/grant-orpc": path.join(packages, "orpc/src/index.ts"),
};

/** The app of the documentation. A page shows its own files, and the rest comes from here. */
const APPS = ["tests/snippets", "examples/desk"].map((app) =>
  fileURLToPath(new URL(app, import.meta.url)),
);

const LENDING = [".artifacts/snippets", "tests/snippets"].map((folder) =>
  fileURLToPath(new URL(folder, import.meta.url)),
);

// Tests run on the sources, so that nobody tests a build of yesterday. `src/rules` belongs to the package whose `/src/` folder holds the importer.
const sources: Plugin = {
  name: "grant-package-sources",
  enforce: "pre",
  resolveId(specifier, importer) {
    const entry = entries[specifier];

    if (entry !== undefined) {
      return entry;
    }

    const boundary = importer?.lastIndexOf("/src/") ?? -1;

    if (!specifier.startsWith("src/") || boundary < 0) {
      return null;
    }

    const own = importer?.slice(0, boundary) ?? "";
    const isLent = LENDING.some((folder) => own.startsWith(folder));

    const file = [own, ...(isLent ? APPS : [])]
      .flatMap((app) =>
        // The last one is for `Button.vue`, which says its ending itself.
        [".ts", ".tsx", ""].map((end) => `${app}/${specifier}${end}`),
      )
      .find((one) => existsSync(one));

    return file ?? null;
  },
};

/** What `scripts/verify-snippets.mjs` writes there from the README and the documentation, after it compiled. */
const SNIPPETS = ".artifacts/snippets/**/src/**/*.test.{ts,tsx}";

const listSnippets = (page: string) =>
  `.artifacts/snippets/${page}/src/**/*.test.{ts,tsx}`;

const VUE_SNIPPETS = listSnippets("packages_vue_README_md");
const SOLID_SNIPPETS = listSnippets("packages_solid_README_md");
const SVELTE_SNIPPETS = listSnippets("packages_svelte_README_md");

const TESTS = ["packages/**/src/**/*.test.{ts,tsx}"];

/** Their files are compiled, and to something else for a server than for a browser. */
const SOLID = "packages/solid/src/**/*.test.{ts,tsx}";
const SVELTE = "packages/svelte/src/**/*.test.ts";
const SERVER = "**/*.server.test.{ts,tsx}";

/** Apps of their own, which use the packages as anybody does. */
const EXAMPLES = ["examples/*/src/**/*.test.{ts,tsx}"];

/** It fills the database of the help desk, which lives in the process of the test. */
const DESK = ["examples/desk/src/tests/setup.ts"];

/** They need a PostgreSQL. */
const POSTGRES = [
  "packages/drizzle/src/postgres/**/*.test.ts",
  "packages/drizzle/src/laws/postgres.property.test.ts",
];

/** The tests of the queries run a second time with the next Drizzle. */
const NEXT_DRIZZLE = [
  {
    find: /^drizzle-orm(?=$|\/)/,
    replacement: "drizzle-orm-1",
  },
];

/** The server a second time with the Hono before. */
const HONO_4 = [
  {
    find: /^hono(?=$|\/)/,
    replacement: "hono-4",
  },
];

const { PLAYWRIGHT_CHROMIUM_EXECUTABLE: executablePath } = process.env;

/** A real Chromium, for what a pretended browser cannot show. A new one each time, because Vitest writes into it. */
const createChromium = (): BrowserConfigOptions => ({
  enabled: true,
  headless: true,
  screenshotFailures: false,
  provider: playwright({
    launchOptions: {
      ...(executablePath !== undefined && { executablePath }),
    },
  }),
  instances: [{ browser: "chromium" }],
});

/** The files of Solid, as a browser gets them. */
const SOLID_PAGE: TestProjectConfiguration = {
  plugins: [solid({ ssr: true })],
  resolve: { conditions: ["development", "browser"] },
};

/** The files of Svelte, as a browser gets them. */
const SVELTE_PAGE: TestProjectConfiguration = {
  plugins: [svelte({ configFile: false })],
  resolve: { conditions: ["browser"] },
};

/** Compiled too, and so not left to Node. */
const COMPILED = [
  /solid-js/,
  /@solidjs\/testing-library/,
  /@testing-library\/svelte/,
];

const PROJECTS: TestProjectConfiguration[] = [
  {
    extends: true,
    test: {
      name: "units",
      include: TESTS,
      exclude: [...configDefaults.exclude, ...POSTGRES, SOLID, SVELTE],
    },
  },
  {
    ...SOLID_PAGE,
    extends: true,
    test: {
      name: "solid",
      environment: "jsdom",
      include: [SOLID],
      exclude: [SERVER],
      server: { deps: { inline: COMPILED } },
    },
  },
  {
    extends: true,
    plugins: [solid({ ssr: true })],
    test: {
      name: "solid server",
      include: ["packages/solid/src/**/*.server.test.tsx"],
    },
  },
  {
    ...SVELTE_PAGE,
    extends: true,
    test: {
      name: "svelte",
      environment: "jsdom",
      include: [SVELTE],
      exclude: [SERVER],
      server: { deps: { inline: COMPILED } },
    },
  },
  {
    extends: true,
    plugins: [svelte({ configFile: false })],
    test: {
      name: "svelte server",
      include: ["packages/svelte/src/**/*.server.test.ts"],
    },
  },
  {
    extends: true,
    test: {
      name: "postgres",
      include: POSTGRES,
      globalSetup: "scripts/vitest-postgres.mjs",
    },
  },
  {
    extends: true,
    test: {
      name: "next drizzle",
      include: ["packages/drizzle/src/**/*.test.ts"],
      globalSetup: "scripts/vitest-postgres.mjs",
      alias: NEXT_DRIZZLE,
    },
  },
  {
    extends: true,
    test: { name: "examples", include: EXAMPLES, setupFiles: DESK },
  },
  {
    extends: true,
    test: {
      name: "hono 4",
      include: ["packages/hono/src/**/*.test.ts"],
      alias: HONO_4,
    },
  },
];

/** The bindings once more in a real Chromium, where React stops in the middle of a list, and the panel, which has styles. */
const BROWSER: TestProjectConfiguration[] = [
  {
    extends: true,
    test: {
      name: "browser",
      include: [
        "packages/react/src/**/*.test.tsx",
        "packages/devtools/src/{dom,react}/**/*.test.{ts,tsx}",
      ],
      browser: createChromium(),
    },
  },
  {
    extends: true,
    // Vitest looks here for the test utils of Vue, and prepares them.
    root: "packages/vue",
    test: {
      name: "browser of Vue",
      include: ["src/**/*.test.ts"],
      browser: createChromium(),
    },
  },
  {
    ...SOLID_PAGE,
    extends: true,
    test: {
      name: "browser of Solid",
      include: [SOLID],
      exclude: [SERVER],
      browser: createChromium(),
    },
  },
  {
    ...SVELTE_PAGE,
    extends: true,
    test: {
      name: "browser of Svelte",
      include: [SVELTE],
      exclude: [SERVER],
      browser: createChromium(),
    },
  },
];

/** `vitest run --mode browser` runs one of these instead of the others. */
const MODES: { [mode: string]: TestProjectConfiguration[] } = {
  browser: BROWSER,
  snippets: [
    {
      extends: true,
      test: {
        name: "snippets",
        include: [SNIPPETS],
        exclude: [
          // Without these it would run the tests of the libraries that a page uses.
          ...configDefaults.exclude,
          VUE_SNIPPETS,
          SOLID_SNIPPETS,
          SVELTE_SNIPPETS,
        ],
        setupFiles: DESK,
      },
    },
    {
      extends: true,
      plugins: [vue()],
      test: {
        name: "snippets of Vue",
        environment: "jsdom",
        include: [VUE_SNIPPETS],
      },
    },
    {
      ...SOLID_PAGE,
      extends: true,
      test: {
        name: "snippets of Solid",
        environment: "jsdom",
        include: [SOLID_SNIPPETS],
        server: { deps: { inline: COMPILED } },
      },
    },
    {
      ...SVELTE_PAGE,
      extends: true,
      test: {
        name: "snippets of Svelte",
        environment: "jsdom",
        include: [SVELTE_SNIPPETS],
        server: { deps: { inline: COMPILED } },
      },
    },
  ],
};

export default defineConfig(({ mode }) => ({
  plugins: [sources],
  test: {
    globals: false,
    allowOnly: false,
    restoreMocks: true,
    // A law asks thousands of times, and a small runner has two processors.
    testTimeout: 60_000,
    // The default is one second, and then a test depends on how fast the machine is.
    expect: { poll: { timeout: 20_000 } },
    projects: MODES[mode] ?? PROJECTS,
    coverage: {
      provider: "v8",
      reportsDirectory: ".artifacts/coverage",
      include: ["packages/**/src/**/*.{ts,tsx,svelte}"],
      exclude: [
        "**/*.tear.ts",
        "**/*.test.{ts,tsx}",
        "**/*.fixture.{ts,tsx,svelte}",
        "**/*.contracts.{ts,tsx}",
        "**/types/**",
      ],
      reporter: ["text", "json-summary"],
      thresholds: {
        lines: 100,
        statements: 100,
        functions: 100,
        branches: 100,
      },
    },
  },
}));
