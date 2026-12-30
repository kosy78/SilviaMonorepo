import { expect, type Page, test } from "@playwright/test";

const metaUrl = /https:\/\/(?:[^/]+\.)?facebook\.(?:net|com)\//;
const campaignPages = ["/prima-intalnire/", "/terapie-online/"];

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
  await page.goto("/prima-intalnire/");
  test.skip(
    (await page.locator("script[data-meta-pixel-id]").count()) === 0,
    "Build with PUBLIC_META_PIXEL_ID to test the pixel.",
  );
});

for (const path of campaignPages) {
  test(`${path} loads the pixel only after acceptance and sends one page view`, async ({
    page,
  }) => {
    const requests = recordMetaRequests(page);
    await page.goto(path);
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
}

test("refusing, and then reloading, never contacts Meta", async ({ page }) => {
  const requests = recordMetaRequests(page);
  await page.locator("[data-analytics-reject]").click();
  await page.reload();
  await expect(page.locator("[data-analytics-consent]")).toBeHidden();
  expect(await storedChoices(page)).toEqual(["rejected", "rejected"]);
  expect(requests).toEqual([]);
});

test("statistics can be accepted without ads", async ({ page }) => {
  const requests = recordMetaRequests(page);
  await page.locator("[data-consent-choices] summary").click();
  await expect(page.locator("[data-choice-marketing]")).not.toBeChecked();
  await page.locator("[data-choice-analytics]").check();
  await page.locator("[data-consent-save]").click();
  await expect(page.locator("[data-analytics-consent]")).toBeHidden();
  expect(await storedChoices(page)).toEqual(["accepted", "rejected"]);
  expect(requests).toEqual([]);
});

test("the rest of the site neither asks about ads nor loads the pixel", async ({
  page,
}) => {
  const requests = recordMetaRequests(page);
  await page.goto("/contact/");
  await expect(page.locator("[data-analytics-consent]")).toBeVisible();
  await expect(page.locator("[data-marketing-consent]:visible")).toHaveCount(0);
  await page.locator("[data-analytics-accept]").click();
  expect(await storedChoices(page)).toEqual(["accepted", null]);
  expect(requests).toEqual([]);
});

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

test("a visit from another page of the site is not reported", async ({
  page,
}) => {
  await page.locator("[data-analytics-accept]").click();
  await page.goto("/blog/");
  const requests = recordMetaRequests(page);
  await page.evaluate(() => {
    const link = document.createElement("a");
    link.href = "/terapie-online/";
    document.body.append(link);
    link.click();
  });
  await page.waitForURL("**/terapie-online/");
  await page.waitForLoadState("networkidle");
  expect(requests).toEqual([]);
});

test("the form sends the meeting format and tells Meta nothing", async ({
  page,
}) => {
  let body = "";
  await page.route("**/api/contact", async (route) => {
    body = route.request().postData() ?? "";
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/terapie-online/");
  await page.locator("[data-analytics-accept]").click();
  await page.locator("#contact-email").fill("test@example.com");
  await page.locator("#contact-name").fill("Test");
  await page.locator("[data-contact-submit]").click();
  await expect(page.locator("[data-contact-status]")).toContainText(
    "Mesajul a fost trimis",
  );
  expect(body).toMatch(/name="meeting_format"\s+online/);
  expect(await pixelCalls(page)).toHaveLength(3);
});
