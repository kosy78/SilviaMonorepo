// @ts-check
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

/**
 * Reads the newest date among `fields` from each Markdown file's frontmatter.
 * @param {string} dir
 * @param {string} urlPrefix
 * @param {string[]} fields
 */
function contentDates(dir, urlPrefix, fields) {
  /** @type {Map<string, string>} */
  const dates = new Map();
  for (const file of readdirSync(new URL(dir, import.meta.url))) {
    if (!file.endsWith(".md")) continue;
    const source = readFileSync(new URL(`${dir}/${file}`, import.meta.url), {
      encoding: "utf8",
    });
    const frontmatter = source.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
    if (!/^draft:\s*false\s*$/m.test(frontmatter)) continue;
    const values = fields
      .map((field) =>
        frontmatter.match(new RegExp(`^${field}:\\s*(\\S+)`, "m")),
      )
      .map((match) => match?.[1])
      .filter((value) => value !== undefined)
      .map((value) => new Date(value).toISOString())
      .sort();
    const newest = values.at(-1);
    if (newest) dates.set(`${urlPrefix}${file.replace(/\.md$/, "")}/`, newest);
  }
  return dates;
}

// A shallow clone reports the latest deploy for every file, which would mark
// unchanged pages as new; such builds leave these pages without lastmod.
function isFullGitHistory() {
  try {
    return (
      execFileSync("git", ["rev-parse", "--is-shallow-repository"], {
        encoding: "utf8",
      }).trim() === "false"
    );
  } catch {
    return false;
  }
}

/** @param {string} pathname */
function pageSourceDate(pathname) {
  const base = `src/pages${pathname.replace(/\/$/, "")}`;
  const file = [`${base}.astro`, `${base}/index.astro`].find((candidate) =>
    existsSync(new URL(candidate, import.meta.url)),
  );
  if (!file) return undefined;
  try {
    const date = execFileSync(
      "git",
      ["log", "-1", "--format=%cI", "--", file],
      { encoding: "utf8", cwd: fileURLToPath(new URL(".", import.meta.url)) },
    ).trim();
    return date ? new Date(date).toISOString() : undefined;
  } catch {
    return undefined;
  }
}

const articleDates = contentDates("./src/content/blog", "/blog/", [
  "publishedAt",
  "updatedAt",
]);
const contentLastmod = new Map([
  ...articleDates,
  ...contentDates("./src/content/arii-de-lucru", "/arii-de-lucru/", [
    "reviewedAt",
  ]),
]);
const gitHistoryAvailable = isFullGitHistory();

export default defineConfig({
  // Domeniu canonic de producție; vezi operations/domain-and-launch.md.
  site: "https://despresine.ro",
  integrations: [
    react(),
    sitemap({
      filter: (page) =>
        !page.endsWith("/design-system/") &&
        !page.endsWith("/reflectie-ghidata/rezultat/") &&
        !page.endsWith("/prima-intalnire/") &&
        !page.endsWith("/terapie-online/"),
      serialize(item) {
        const { pathname } = new URL(item.url);
        const lastmod =
          contentLastmod.get(pathname) ??
          // The blog index changes whenever a newer article is published.
          (pathname === "/blog/"
            ? [...articleDates.values()].sort().at(-1)
            : gitHistoryAvailable
              ? pageSourceDate(pathname)
              : undefined);
        return lastmod ? { ...item, lastmod } : item;
      },
    }),
  ],
  redirects: {
    "/despre-silvia/": {
      destination: "/competente/",
      status: 308,
    },
  },
  trailingSlash: "always",
  vite: {
    plugins: [tailwindcss()],
    server: {
      fs: {
        // Local dependencies may be symlinked into the shared package cache.
        allow: [
          fileURLToPath(new URL(".", import.meta.url)),
          realpathSync(new URL("./node_modules", import.meta.url)),
        ],
      },
    },
  },
});
