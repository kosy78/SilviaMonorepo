import { expect, type Page, test } from "@playwright/test";

const metaUrl = /https:\/\/(?:[^/]+\.)?facebook\.(?:net|com)\//;
const adUrl = "/contact/?utm_source=meta";

function recordMetaRequests(page: Page): string[] {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (metaUrl.test(request.url())) requests.push(request.url());
  });
  return requests;
}

const storedChoices = (page: Page) =>
  page.evaluate(() => [
    localStorage.getItem("silvia.analyticsConsent"),
    localStorage.getItem("silvia.marketingConsent"),
  ]);

const pixelCalls = (page: Page) =>
  page.evaluate(() =>
    (
      (window as unknown as { fbq?: { queue: ArrayLike<unknown>[] } }).fbq
        ?.queue ?? []
    ).map((call) => Array.from(call)),
  );

test.beforeEach(async ({ page }) => {
  await page.route(
    /googletagmanager\.com|google-analytics\.com|facebook\.(net|com)/,
    (route) =>
      route.fulfill({ body: "", contentType: "application/javascript" }),
  );
  await page.goto(adUrl);
  test.skip(
    (await page.locator("script[data-meta-pixel-id]").count()) === 0,
    "Build with PUBLIC_META_PIXEL_ID to test the pixel.",
  );
});

test("an ad visit loads the pixel only after acceptance and sends one page view", async ({
  page,
}) => {
  const requests = recordMetaRequests(page);
  await page.goto(adUrl);
  await expect(page.locator("[data-analytics-consent]")).toBeVisible();
  expect(requests).toEqual([]);

  await page.locator("[data-analytics-accept]").click();
  await expect.poll(() => requests.length).toBe(1);
  expect(await storedChoices(page)).toEqual(["accepted", "accepted"]);
  expect(await pixelCalls(page)).toEqual([
    ["set", "autoConfig", false, "1234567890"],
    ["init", "1234567890"],
    ["track", "PageView"],
  ]);
});

test("refusing, and then reloading, never contacts Meta", async ({ page }) => {
  const requests = recordMetaRequests(page);
  await page.locator("[data-analytics-reject]").click();
  await page.reload();
  await expect(page.locator("[data-analytics-consent]")).toBeHidden();
  expect(await storedChoices(page)).toEqual(["rejected", "rejected"]);
  expect(requests).toEqual([]);
});

test("an ad visit names Meta Pixel in the consent card", async ({ page }) => {
  await expect(page.locator("[data-marketing-text]")).toBeVisible();
  await expect(page.locator("[data-analytics-only-text]")).toBeHidden();
});

for (const path of ["/contact/", "/?utm_source=meta"]) {
  test(`${path} neither asks about ads nor loads the pixel`, async ({
    page,
  }) => {
    const requests = recordMetaRequests(page);
    await page.goto(path);
    await expect(page.locator("[data-analytics-consent]")).toBeVisible();
    await expect(page.locator("[data-marketing-text]")).toBeHidden();
    await expect(page.locator("[data-analytics-only-text]")).toBeVisible();
    await page.locator("[data-analytics-accept]").click();
    expect(await storedChoices(page)).toEqual(["accepted", null]);
    expect(requests).toEqual([]);
  });
}

test("an earlier answer about statistics does not count as consent for ads", async ({
  page,
}) => {
  const requests = recordMetaRequests(page);
  await page.evaluate(() =>
    localStorage.setItem("silvia.analyticsConsent", "accepted"),
  );
  await page.reload();
  await expect(page.locator("[data-analytics-consent]")).toBeVisible();
  expect(requests).toEqual([]);
});

test("consent can be withdrawn from any page and removes Meta cookies", async ({
  page,
}) => {
  await page.locator("[data-analytics-accept]").click();
  await page.evaluate(() => {
    document.cookie = "_fbp=test; path=/";
    document.cookie = "_fbc=test; path=/";
  });
  await page.goto("/blog/");
  await page.locator("[data-analytics-settings]").click();
  await page.locator("[data-analytics-reject]").click();
  expect(await storedChoices(page)).toEqual(["rejected", "rejected"]);
  expect(await page.evaluate(() => document.cookie)).not.toContain("_fb");
});

test("sending the form tells Meta nothing", async ({ page }) => {
  await page.route("**/api/contact", async (route) => {
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto(adUrl);
  await page.locator("[data-analytics-accept]").click();
  await page.locator("#contact-email").fill("test@example.com");
  await page.locator("#contact-name").fill("Test");
  await page.locator("[data-contact-submit]").click();
  await expect(page.locator("[data-contact-status]")).toContainText(
    "Mesajul a fost trimis",
  );
  expect(await pixelCalls(page)).toHaveLength(3);
});
