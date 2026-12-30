const AUTH_REALM = "DespreSine preview";
const WELL_KNOWN_PREFIX = "/.well-known/";
const CONTACT_PATH = "/api/contact";
const GOOGLE_VERIFICATION_ASSET_PATH = "/google21b3f224fa7179c8";
const FINGERPRINTED_ASSET_PATH = /^\/_astro\/[^/]+\.[A-Za-z0-9_-]{8,}\.[^/]+$/;
const LEGACY_COMPETENCIES_PATHS = new Set([
  "/despre-silvia",
  "/despre-silvia/",
]);
const COMPETENCIES_PATH = "/competente/";
const TRAILING_SLASH_EXCLUDED_PREFIXES = [
  "/.well-known",
  "/_astro",
  "/api",
  "/cdn-cgi",
];
// Public files without a content hash in their name, so they get a shorter
// lifetime than /_astro/ assets and can still be replaced in place.
const STABLE_PUBLIC_ASSET_PATH =
  /^\/(?:fonts|images|videos)\/[^?#]+\.[A-Za-z0-9]+$|^\/(?:favicon\.svg|favicon-32x32\.png|apple-touch-icon\.png)$/;
const STABLE_PUBLIC_ASSET_CACHE =
  "public, max-age=604800, stale-while-revalidate=86400";
// Google Analytics (after consent) and the Contact page map are the only
// third parties. Astro emits inline scripts and style attributes, so those
// stay allowed; everything else is limited to the listed origins.
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://maps.googleapis.com https://*.gstatic.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' data: blob: https://*.googleapis.com https://*.gstatic.com https://*.google.com https://*.googleusercontent.com https://*.google-analytics.com https://*.googletagmanager.com",
  "font-src 'self' https://fonts.gstatic.com",
  "connect-src 'self' https://*.googleapis.com https://*.gstatic.com https://*.google.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com",
  "frame-src https://www.google.com",
  "media-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");
// Meta Pixel (after its own consent) is limited to the ad landing pages, so no
// other page can reach Meta.
const CAMPAIGN_PATHS = new Set(["/prima-intalnire/", "/terapie-online/"]);
const CAMPAIGN_CONTENT_SECURITY_POLICY = CONTENT_SECURITY_POLICY.replace(
  "script-src 'self'",
  "script-src 'self' https://connect.facebook.net",
)
  .replace("img-src 'self'", "img-src 'self' https://www.facebook.com")
  .replace(
    "connect-src 'self'",
    "connect-src 'self' https://www.facebook.com https://connect.facebook.net",
  );
const SECURITY_HEADERS = {
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Frame-Options": "DENY",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Permissions-Policy":
    "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
};
const LLMS_TXT_PATH = "/llms.txt";
const LLMS_TXT_LINK = '</llms.txt>; rel="describedby"; type="text/plain"';
const MAX_CONTACT_BODY_BYTES = 12_000;
const MAX_REFLECTION_RESULT_LENGTH = 2_000;
const CONTACT_FORMATS = new Set(["", "cabinet", "online", "nesigur"]);

function unauthorized() {
  return new Response("Authentication required.", {
    status: 401,
    headers: {
      "Cache-Control": "no-store",
      "WWW-Authenticate": `Basic realm="${AUTH_REALM}", charset="UTF-8"`,
    },
  });
}

function unavailable() {
  return new Response("Password protection is not configured.", {
    status: 503,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

function parseBasicAuth(header) {
  if (!header || !header.startsWith("Basic ")) {
    return null;
  }

  try {
    const decoded = atob(header.slice("Basic ".length));
    const separator = decoded.indexOf(":");

    if (separator === -1) {
      return null;
    }

    return {
      username: decoded.slice(0, separator),
      password: decoded.slice(separator + 1),
    };
  } catch {
    return null;
  }
}

function constantTimeEqual(left, right) {
  if (left.length !== right.length) {
    return false;
  }

  let diff = 0;

  for (let index = 0; index < left.length; index += 1) {
    diff |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }

  return diff === 0;
}

function jsonResponse(payload, status = 200) {
  return Response.json(payload, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

function normalizeField(value) {
  return typeof value === "string" ? value.trim() : "";
}

function isValidEmail(value) {
  return (
    value.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) &&
    !/[\r\n]/.test(value)
  );
}

function isSameOrigin(request, url) {
  const origin = request.headers.get("Origin");

  if (!origin) {
    return false;
  }

  try {
    return new URL(origin).origin === url.origin;
  } catch {
    return false;
  }
}

function shouldRedirectToTrailingSlash(request, url) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return false;
  }

  if (url.pathname === "/" || url.pathname.endsWith("/")) {
    return false;
  }

  if (
    TRAILING_SLASH_EXCLUDED_PREFIXES.some(
      (prefix) =>
        url.pathname === prefix || url.pathname.startsWith(`${prefix}/`),
    )
  ) {
    return false;
  }

  return !/\/[^/]+\.[^/]+$/.test(url.pathname);
}

async function readBodyWithinLimit(request, limit) {
  if (!request.body) {
    return new Uint8Array();
  }

  const reader = request.body.getReader();
  const chunks = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      totalBytes += value.byteLength;
      if (totalBytes > limit) {
        await reader.cancel();
        return null;
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const body = new Uint8Array(totalBytes);
  let offset = 0;

  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return body;
}

async function handleContact(context, url) {
  const { request } = context;

  if (request.method !== "POST") {
    return new Response(null, {
      status: 405,
      headers: {
        Allow: "POST",
        "Cache-Control": "no-store",
      },
    });
  }

  if (!isSameOrigin(request, url)) {
    return jsonResponse({ ok: false }, 403);
  }

  const contentLengthHeader = request.headers.get("Content-Length");
  if (contentLengthHeader !== null) {
    const contentLength = Number(contentLengthHeader);

    if (!Number.isSafeInteger(contentLength) || contentLength < 0) {
      return jsonResponse({ ok: false }, 400);
    }

    if (contentLength > MAX_CONTACT_BODY_BYTES) {
      return jsonResponse({ ok: false }, 413);
    }
  }

  const contentType = request.headers.get("Content-Type") || "";
  if (
    !contentType.startsWith("multipart/form-data") &&
    !contentType.startsWith("application/x-www-form-urlencoded")
  ) {
    return jsonResponse({ ok: false }, 415);
  }

  let body;
  try {
    body = await readBodyWithinLimit(request, MAX_CONTACT_BODY_BYTES);
  } catch {
    return jsonResponse({ ok: false }, 400);
  }

  if (body === null) {
    return jsonResponse({ ok: false }, 413);
  }

  let formData;
  try {
    formData = await new Response(body, {
      headers: { "Content-Type": contentType },
    }).formData();
  } catch {
    return jsonResponse({ ok: false }, 400);
  }

  if ([...formData.values()].some((value) => typeof value !== "string")) {
    return jsonResponse({ ok: false }, 400);
  }

  const honeypot = normalizeField(formData.get("company"));
  if (honeypot) {
    return jsonResponse({ ok: true });
  }

  const name = normalizeField(formData.get("name"));
  const email = normalizeField(formData.get("email"));
  const meetingFormat = normalizeField(formData.get("meeting_format"));
  const availability = normalizeField(formData.get("availability"));
  const reflectionResult = normalizeField(formData.get("reflection_result"));

  if (
    !name ||
    name.length > 100 ||
    !isValidEmail(email) ||
    !CONTACT_FORMATS.has(meetingFormat) ||
    availability.length > 400 ||
    reflectionResult.length > MAX_REFLECTION_RESULT_LENGTH
  ) {
    return jsonResponse({ ok: false }, 400);
  }

  if (!context.env.CONTACT_MAILER?.fetch) {
    return jsonResponse({ ok: false }, 503);
  }

  let mailResponse;
  try {
    mailResponse = await context.env.CONTACT_MAILER.fetch(
      "https://contact-mailer.internal/send",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          meetingFormat,
          availability,
          ...(reflectionResult ? { reflectionResult } : {}),
        }),
      },
    );
  } catch {
    return jsonResponse({ ok: false }, 502);
  }

  if (!mailResponse.ok) {
    return jsonResponse({ ok: false }, 502);
  }

  return jsonResponse({ ok: true });
}

export async function onRequest(context) {
  const url = new URL(context.request.url);

  if (
    url.hostname === "www.despresine.ro" ||
    url.hostname === "silvia-dinu-website.pages.dev"
  ) {
    url.hostname = "despresine.ro";
    return Response.redirect(url.toString(), 308);
  }

  if (LEGACY_COMPETENCIES_PATHS.has(url.pathname)) {
    url.pathname = COMPETENCIES_PATH;
    return Response.redirect(url.toString(), 308);
  }

  if (url.pathname.startsWith(WELL_KNOWN_PREFIX)) {
    return context.next();
  }

  // Only the canonical production host is public. Branch and deployment
  // previews retain the existing password gate, independently of production.
  const isPublicSite = url.hostname === "despresine.ro";

  if (!isPublicSite) {
    const expectedUsername = context.env.SITE_PASSWORD_USER;
    const expectedPassword = context.env.SITE_PASSWORD;

    if (!expectedUsername || !expectedPassword) {
      return unavailable();
    }

    const credentials = parseBasicAuth(
      context.request.headers.get("Authorization"),
    );

    if (
      !credentials ||
      !constantTimeEqual(credentials.username, expectedUsername) ||
      !constantTimeEqual(credentials.password, expectedPassword)
    ) {
      return unauthorized();
    }
  }

  if (url.pathname === CONTACT_PATH) {
    return handleContact(context, url);
  }

  // Pages redirects .html files to extensionless URLs. Fetch this asset
  // internally so Google receives its exact verification URL without a
  // redirect loop with our page trailing-slash rule.
  const isGoogleVerification =
    url.pathname === `${GOOGLE_VERIFICATION_ASSET_PATH}.html` ||
    url.pathname === GOOGLE_VERIFICATION_ASSET_PATH;
  if (isGoogleVerification) url.pathname = GOOGLE_VERIFICATION_ASSET_PATH;

  if (
    !isGoogleVerification &&
    shouldRedirectToTrailingSlash(context.request, url)
  ) {
    url.pathname = `${url.pathname}/`;
    return Response.redirect(url.toString(), 308);
  }

  // llms.txt is already a Markdown summary of the site, so agents that ask the
  // homepage for Markdown get it instead of a second copy of the page.
  const isHomepage = url.pathname === "/";
  const wantsMarkdown =
    isHomepage &&
    (context.request.method === "GET" || context.request.method === "HEAD") &&
    context.request.headers.get("Accept")?.includes("text/markdown");
  if (wantsMarkdown) url.pathname = LLMS_TXT_PATH;

  const response =
    isGoogleVerification || wantsMarkdown
      ? await context.next(new Request(url, context.request))
      : await context.next();
  const securedResponse = withSecurityHeaders(response, url.pathname);
  if (isHomepage) securedResponse.headers.append("Vary", "Accept");
  if (wantsMarkdown && response.ok) {
    securedResponse.headers.set("Content-Type", "text/markdown; charset=utf-8");
  }

  if (!isPublicSite) {
    securedResponse.headers.set("Cache-Control", "private, no-store");
    securedResponse.headers.set("X-Robots-Tag", "noindex, nofollow");
    return securedResponse;
  }

  const isCacheableRead =
    (context.request.method === "GET" || context.request.method === "HEAD") &&
    (response.status === 200 || response.status === 304);
  // Astro changes the filename when an asset changes. Cache only these
  // versioned assets for a year; HTML and discovery files stay fresh.
  if (isCacheableRead && FINGERPRINTED_ASSET_PATH.test(url.pathname)) {
    securedResponse.headers.set(
      "Cache-Control",
      "public, max-age=31536000, immutable",
    );
  } else if (isCacheableRead && STABLE_PUBLIC_ASSET_PATH.test(url.pathname)) {
    securedResponse.headers.set("Cache-Control", STABLE_PUBLIC_ASSET_CACHE);
  }
  // RFC 8288 pointer so agents can find the site summary without guessing.
  if (isHomepage) {
    securedResponse.headers.set("Link", LLMS_TXT_LINK);
  }
  return securedResponse;
}

function withSecurityHeaders(response, pathname) {
  const securedResponse = new Response(response.body, response);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    securedResponse.headers.set(name, value);
  }
  if (securedResponse.headers.get("Content-Type")?.startsWith("text/html")) {
    securedResponse.headers.set(
      "Content-Security-Policy",
      CAMPAIGN_PATHS.has(pathname)
        ? CAMPAIGN_CONTENT_SECURITY_POLICY
        : CONTENT_SECURITY_POLICY,
    );
  }
  return securedResponse;
}
