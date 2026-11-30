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
    const previous = readExistingSitemap(publicDir);
    const fresh = new Map(entries.map((entry) => [entry.loc, entry]));
    const merged: SitemapEntry[] = previous.map((entry) => {
      const next = fresh.get(entry.loc);
      fresh.delete(entry.loc);
      return {
        ...(next ?? entry),
        loc: entry.loc,
        lastmod: entry.lastmod ?? next?.lastmod,
      };
    });
    for (const entry of entries) {
      if (fresh.has(entry.loc)) merged.push(entry);
    }
    entries = merged;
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
