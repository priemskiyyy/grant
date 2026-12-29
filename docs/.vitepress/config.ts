import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitepress";

const repository = "https://github.com/priemskiyyy/grant";
const site = "https://priemskiyyy.github.io/grant/";

const description =
  "Who may do what, and why not: rules written once as data, and asked by the server, the query of a list and the button.";

const guide = [
  { text: "What Grant is", link: "/" },
  { text: "Getting started", link: "/getting-started" },
  { text: "The rules", link: "/rules" },
  { text: "The answers", link: "/answers" },
  { text: "Who has what", link: "/roles" },
  { text: "The server", link: "/server" },
  { text: "The screen", link: "/screen" },
  { text: "How a change gets there", link: "/changes" },
  { text: "Testing", link: "/testing" },
  { text: "Troubleshooting", link: "/troubleshooting" },
  { text: "What was checked", link: "/verification" },
];

const packages = [
  { text: "Hono", link: "/packages/hono" },
  { text: "oRPC", link: "/packages/orpc" },
  { text: "Effect", link: "/packages/effect" },
  { text: "Drizzle", link: "/packages/drizzle" },
  { text: "React", link: "/packages/react" },
  { text: "Vue", link: "/packages/vue" },
  { text: "Solid", link: "/packages/solid" },
  { text: "Svelte", link: "/packages/svelte" },
  { text: "HTTP", link: "/packages/http" },
  { text: "Simulcast", link: "/packages/simulcast" },
  { text: "Devtools", link: "/packages/devtools" },
  { text: "The command", link: "/packages/cli" },
];

const sidebar = [
  { text: "Guide", items: guide },
  { text: "Packages", items: packages },
];

const INCLUDE = /^<!--@include: (.+)-->$/m;

/** The text of a page. The page of a package is its README. */
const readPage = async (file: string) => {
  const source = await readFile(file, "utf8");
  const [line, from] = source.match(INCLUDE) ?? [];

  if (line === undefined || from === undefined) {
    return source;
  }

  const included = await readFile(
    path.resolve(path.dirname(file), from),
    "utf8",
  );

  // Not as a text to put in, where `$&` would mean something.
  return source.replace(line, () => included);
};

/** The whole documentation as text, for coding agents. */
const writeForAgents = async (from: string, to: string) => {
  const pages = await Promise.all(
    [...guide, ...packages].map(async ({ link, text }) => {
      const file = link === "/" ? "/index" : link;
      const source = await readPage(path.join(from, `${file}.md`));
      const [, summary = ""] = source.match(/^description: "(.+)"$/m) ?? [];

      return { text, summary, source, url: `${site}${link.slice(1)}` };
    }),
  );

  const list = pages.map(
    ({ summary, text, url }) => `- [${text}](${url}): ${summary}`,
  );

  await writeFile(
    path.join(to, "llms.txt"),
    ["# Grant", `> ${description}`, "## Docs", list.join("\n"), ""].join(
      "\n\n",
    ),
  );
  await writeFile(
    path.join(to, "llms-full.txt"),
    pages.map(({ source, url }) => `<!-- ${url} -->\n${source}`).join("\n\n"),
  );
};

export default defineConfig({
  // The site is served from a GitHub Pages project path, locally as well as deployed.
  base: "/grant/",
  lang: "en-US",
  title: "Grant",
  description,
  head: [
    [
      "link",
      { rel: "icon", type: "image/svg+xml", href: "/grant/favicon.svg" },
    ],
    ["meta", { name: "theme-color", content: "#312e81" }],
    ["meta", { property: "og:type", content: "website" }],
    ["meta", { property: "og:site_name", content: "Grant" }],
  ],
  sitemap: { hostname: site },
  vite: {
    resolve: {
      alias: { src: fileURLToPath(new URL(".", import.meta.url)) },
    },
  },
  transformHead: ({ pageData }) => {
    const page = pageData.relativePath
      .replace(/\.md$/, "")
      .replace(/^index$/, "");

    const url = `${site}${page}`;

    return [
      ["link", { rel: "canonical", href: url }],
      ["meta", { property: "og:url", content: url }],
      ["meta", { property: "og:title", content: pageData.title }],
      ["meta", { property: "og:description", content: pageData.description }],
    ];
  },
  buildEnd: async ({ outDir, srcDir }) => {
    await writeFile(
      path.join(outDir, "robots.txt"),
      `User-agent: *\nAllow: /\nSitemap: ${site}sitemap.xml\n`,
    );
    await writeForAgents(srcDir, outDir);
  },
  cleanUrls: true,
  themeConfig: {
    logo: { src: "/favicon.svg", alt: "" },
    socialLinks: [{ icon: "github", link: repository }],
    editLink: { pattern: `${repository}/edit/main/docs/:path` },
    sidebar,
    search: { provider: "local" },
    outline: { level: [2, 3] },
    footer: { message: "Released under the MIT License." },
  },
});
