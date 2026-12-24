import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// The Milestone 1 review pages. Each must load, show its heading, stay inside the
// viewport on phones, log no errors, and have no serious accessibility violations.
const pages = [
  { path: "/", heading: /Equipping the saints/i },
  { path: "/about/", heading: /./ },
  { path: "/gallery/", heading: /./ },
  { path: "/needs/", heading: /Real needs/i },
  { path: "/pray/", heading: /./ },
  { path: "/pray/watches/", heading: /./ },
  { path: "/give/", heading: /Give/i },
  { path: "/missionaries/", heading: /labourers/i },
  { path: "/sahel-welfare/", heading: /Protect their families/i },
  { path: "/contact/", heading: /hear from you/i },
  { path: "/privacy/", heading: /Privacy/i },
  { path: "/terms/", heading: /Terms/i },
  { path: "/admin/login/", heading: /Staff sign in/i },
];

for (const { path, heading } of pages) {
  test(`${path} renders cleanly`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

    await page.goto(path);
    await expect(page.locator("h1").first()).toHaveText(heading);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, "page scrolls sideways").toBeLessThanOrEqual(1);

    const { violations } = await new AxeBuilder({ page }).analyze();
    const serious = violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => `${v.id}: ${v.nodes.length} node(s) – ${v.help}`);
    expect(serious, serious.join("\n")).toEqual([]);

    expect(errors.filter((e) => !/favicon|Failed to load resource/.test(e))).toEqual([]);
  });
}

test("fund a need: board → detail → give panel", async ({ page }) => {
  await page.goto("/needs/");
  const first = page.locator('a[href*="/needs/JLN-"]').first();
  await expect(first).toBeVisible();
  await Promise.all([page.waitForURL(/\/needs\/JLN-\d+/, { timeout: 45_000 }), first.click()]);
  await expect(page.getByText(/Fund the remainder/i).first()).toBeVisible();
});

test("prayer watch detail lists shifts", async ({ page }) => {
  await page.goto("/pray/watches/");
  await Promise.all([
    page.waitForURL(/\/pray\/watches\/[a-z0-9-]+/, { timeout: 45_000 }),
    page.locator('a[href*="/pray/watches/"]').first().click(),
  ]);
  await expect(page.locator("h1")).toBeVisible();
});

test("gallery lightbox opens and closes with Escape", async ({ page }) => {
  await page.goto("/gallery/");
  await page
    .getByRole("button", { name: /View full size/ })
    .first()
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("missionary directory → profile", async ({ page }) => {
  await page.goto("/missionaries/");
  await expect(page.getByRole("link", { name: /Read more/ }).first()).toBeVisible();
  await Promise.all([
    page.waitForURL(/\/missionaries\/[a-z0-9-]+/, { timeout: 45_000 }),
    page
      .getByRole("link", { name: /Read more/ })
      .first()
      .click(),
  ]);
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.getByText(/Monthly support goal/)).toBeVisible();
});

test("contact form sends and confirms", async ({ page }) => {
  await page.goto("/contact/?topic=CHURCH_PARTNERSHIP", { waitUntil: "networkidle" });
  await expect(page.getByRole("radio", { name: /Church or group partnership/ })).toBeChecked();
  await page.getByLabel(/Your name/).fill("E2E Tester");
  await page.getByLabel(/^Email/).fill("e2e@example.org");
  await page.getByLabel(/^Message/).fill("Testing the contact form from the browser tests.");
  await page.getByRole("button", { name: /Send message/ }).click();
  await expect(page.getByText(/our partnerships team/)).toBeVisible();
});

test("welfare calculator prices a plan and fills in the contact form", async ({ page }) => {
  await page.goto("/sahel-welfare/", { waitUntil: "networkidle" });
  await expect(page.getByTestId("payment")).toHaveText("$308.33");
  await page.getByRole("radio", { name: /Sahel Anchor/ }).check();
  await page.getByRole("slider", { name: /How many families/ }).fill("3");
  await page.getByText("Quarterly", { exact: true }).click();
  await expect(page.getByTestId("payment")).toHaveText("$7,237.50");
  await Promise.all([
    page.waitForURL(/\/contact/, { timeout: 45_000 }),
    page.getByRole("link", { name: /Register interest/ }).click(),
  ]);
  await expect(page.getByLabel(/^Message/)).toHaveValue(/3 missionary families on the Sahel Anchor plan/);
});
