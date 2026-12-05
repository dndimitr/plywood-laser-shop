import "dotenv/config";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { isLocalDbMode } from "../src/lib/local-store";
import {
  buildSitemapEntries,
  entriesToSitemapTxt,
  entriesToSitemapXml,
  type SitemapEntry,
} from "../src/lib/sitemap-data";

/** Published sitemap rows, in file order, when this build has no production DB. */
function readExistingSitemap(publicDir: string): SitemapEntry[] {
  const file = join(publicDir, "sitemap.xml");
  if (!existsSync(file)) return [];
  const xml = readFileSync(file, "utf8");
  const entries: SitemapEntry[] = [];
  const re = /<loc>([^<]+)<\/loc>(?:\s*<lastmod>([^<]+)<\/lastmod>)?/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(xml))) {
    entries.push({
      loc: match[1],
      ...(match[2] ? { lastmod: match[2] } : {}),
    });
  }
  return entries;
}

/** Keep published product URLs if the build environment cannot reach the database. */
function fallbackProductEntries(publicDir: string): SitemapEntry[] {
  const file = join(publicDir, "sitemap.txt");
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.includes("/products/"))
    .map((loc) => ({
      loc,
      changefreq: "weekly" as const,
      priority: 0.8,
    }));
}

async function main() {
  let entries = await buildSitemapEntries();
  const publicDir = join(process.cwd(), "public");
  if (!entries.some((entry) => entry.loc.includes("/products/"))) {
    const seen = new Set(entries.map((entry) => entry.loc));
    for (const entry of fallbackProductEntries(publicDir)) {
      if (!seen.has(entry.loc)) {
        seen.add(entry.loc);
        entries.push(entry);
      }
    }
  }
  if (isLocalDbMode()) {
    // A local JSON catalog is seeded with "now", which is not a content date.
    // Keep a previously published lastmod for URLs that already had one, and
    // do not invent one for new URLs. Production builds use the database.
    const today = new Date().toISOString().slice(0, 10);
    const productDates = entries
      .filter((entry) => entry.loc.includes("/products/") && entry.lastmod)
      .map((entry) => entry.lastmod);
    const seededToday =
      productDates.length > 0 && productDates.every((date) => date === today);
    if (seededToday) {
      const previous = new Map(
        readExistingSitemap(publicDir).map((entry) => [entry.loc, entry.lastmod]),
      );
      entries = entries.map((entry) => {
        const kept = previous.get(entry.loc);
        if (kept) return { ...entry, lastmod: kept };
        const rest = { ...entry };
        delete rest.lastmod;
        return rest;
      });
    }
  }
  mkdirSync(publicDir, { recursive: true });
  writeFileSync(join(publicDir, "sitemap.xml"), entriesToSitemapXml(entries));
  writeFileSync(join(publicDir, "sitemap.txt"), entriesToSitemapTxt(entries));
  console.log(
    `Wrote public/sitemap.xml and public/sitemap.txt (${entries.length} URLs).`,
  );
}

main().catch((err) => {
  console.error("[write-sitemap]", err);
  process.exit(1);
});
