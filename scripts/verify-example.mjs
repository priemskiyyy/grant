import assert from "node:assert/strict";
import path from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { chromium } from "playwright";
import { build, createServer } from "vite";
import { workspace } from "./packages.mjs";

// `examples/desk` in two real browsers: one person takes a role away, and the button of the other one goes dark. No unit test has the server, the stream and the screen at once.

const root = path.join(workspace, "examples/desk");
const { PLAYWRIGHT_CHROMIUM_EXECUTABLE: executablePath } = process.env;

const verifyRelease = async () => {
  const { output } = await build({
    root,
    configFile: path.join(root, "vite.config.ts"),
    logLevel: "error",
    build: { write: false },
  });

  const code = output.map((part) => part.code ?? "").join("");

  assert(code.includes("Only for "), "The page is not in its bundle");
  assert(!code.includes("See it as"), "The devtools are in a release");

  // Vite sets it for itself, and the server below is no release.
  delete process.env.NODE_ENV;
};

await verifyRelease();

const server = await createServer({
  root,
  configFile: path.join(root, "vite.config.ts"),
  logLevel: "error",
  server: { port: 0, host: "127.0.0.1" },
});

await server.listen();

const { port } = server.httpServer.address();
const browser = await chromium.launch({ executablePath });

const open = async (name) => {
  const context = await browser.newContext({
    viewport: { width: 1100, height: 760 },
  });

  const page = await context.newPage();

  page.setDefaultTimeout(15_000);
  page.on("pageerror", (error) => assert.fail(`${name}: ${error.stack}`));
  page.on("console", (message) => {
    // Chromium writes down every request that was refused or had no network, and both are what is tested here.
    if (
      message.type() === "error" &&
      !message.text().startsWith("Failed to load resource")
    ) {
      assert.fail(`${name}: ${message.text()}`);
    }
  });

  await page.goto(`http://127.0.0.1:${port}`);
  await page.getByRole("button", { name, exact: true }).click();

  return page;
};

const getButton = (page, ticket, name) =>
  page
    .locator(`[data-ticket="${ticket}"]`)
    .getByRole("button", { name, exact: true });

const waitUntil = async (what, isSo) => {
  const end = Date.now() + 15_000;

  while (!(await isSo())) {
    assert(Date.now() < end, `This never happened: ${what}`);
    await wait(20);
  }
};

try {
  const cleo = await open("cleo");
  const ada = await open("ada");
  const reply = getButton(cleo, "k1", "Reply");

  await waitUntil("Cleo may reply", () => reply.isEnabled());

  // Not hers, and closed: two buttons, two reasons.
  assert.equal(
    await getButton(cleo, "k2", "Reply").getAttribute("title"),
    "This one is not yours",
  );
  assert.equal(
    await getButton(cleo, "k4", "Reply").getAttribute("title"),
    "It is closed",
  );

  // The list is the one of Support, and nobody drew a panel for her.
  assert.equal(await cleo.locator('[data-ticket="k3"]').count(), 0);
  assert.equal(await cleo.getByLabel("Cleo in Support").count(), 0);

  await ada.getByLabel("Cleo in Support").selectOption("nothing");
  await waitUntil("the tickets of Cleo are gone", async () => {
    return (await cleo.locator("[data-ticket]").count()) === 0;
  });

  await ada.getByLabel("Cleo in Support").selectOption("lead");
  await waitUntil("Cleo leads", () =>
    getButton(cleo, "k2", "Reply").isEnabled(),
  );
  await cleo.getByLabel("Bob in Support").waitFor();

  // Without a network she keeps her buttons, and with it the truth comes back.
  await cleo.context().setOffline(true);
  await ada.getByLabel("Cleo in Support").selectOption("agent");
  assert(await getButton(cleo, "k2", "Reply").isEnabled());
  await cleo.context().setOffline(false);
  await waitUntil("Cleo is an agent again", () =>
    getButton(cleo, "k2", "Reply").isDisabled(),
  );

  // "See it as" changes the screen, and the server says the same as before.
  await cleo.getByRole("button", { name: /grant/i }).last().click();
  await cleo.getByRole("button", { name: "lead", exact: true }).click();
  await waitUntil("the screen is the one of a lead", () =>
    getButton(cleo, "k2", "Reply").isEnabled(),
  );
  await cleo.screenshot({ path: path.join(workspace, ".artifacts/desk.png") });

  const said = cleo.waitForEvent("dialog");
  const pressed = getButton(cleo, "k2", "Reply").click();
  const dialog = await said;

  assert.equal(dialog.message(), "The server said no.");
  await dialog.accept();
  await pressed;

  await cleo.getByRole("button", { name: "myself", exact: true }).click();
  await waitUntil("the screen is hers again", () =>
    getButton(cleo, "k2", "Reply").isDisabled(),
  );
} finally {
  await browser.close();
  await server.close();
}

console.log(
  "Two browsers and one server: a role that is taken away leaves the other screen at once, a screen that pretends gets nothing from the server, and the devtools stay out of a release.",
);
