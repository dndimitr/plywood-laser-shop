import { prisma } from "@/lib/db";
import { catalogProductWhere } from "@/lib/catalog-where";
import {
  CATALOG_PAGE_SIZE,
  catalogPageCount,
  catalogPageHref,
} from "@/lib/catalog-page";
import {
  CATEGORY_LANDINGS,
  categoryLandingPath,
} from "@/lib/category-landings";
import {
  blogIndexPath,
  giftGuidePath,
  giftGuidesNewestFirst,
} from "@/lib/gift-guides";
import { productSuitsNameGift } from "@/lib/name-gifts";
import { OCCASIONS, occasionPath } from "@/lib/occasions";
import { CANONICAL_SITE_URL } from "@/lib/seo";

export type SitemapEntry = {
  loc: string;
  lastmod?: string;
  changefreq?:
    | "always"
    | "hourly"
    | "daily"
    | "weekly"
    | "monthly"
    | "yearly"
    | "never";
  priority?: number;
};

/** Stay under Vercel Hobby's 10s function limit (cold Neon + query). */
const PRODUCT_QUERY_MS = 3_500;

type SitemapProduct = {
  slug: string;
  updatedAt: Date;
  category: string;
  name: string;
  description: string;
};

function formatLastmod(d: Date | undefined): string | undefined {
  if (!d || Number.isNaN(d.getTime())) return undefined;
  return d.toISOString().slice(0, 10);
}

function newestDate(dates: Date[]): Date | undefined {
  const valid = dates.filter((date) => !Number.isNaN(date.getTime()));
  if (!valid.length) return undefined;
  return new Date(Math.max(...valid.map((date) => date.getTime())));
}

function maxUpdatedAt(products: SitemapProduct[]): Date | undefined {
  return newestDate(products.map((product) => product.updatedAt));
}

function entry(
  path: string,
  opts: {
    changefreq: NonNullable<SitemapEntry["changefreq"]>;
    priority: number;
    updatedAt?: Date;
  },
): SitemapEntry {
  const lastmod = formatLastmod(opts.updatedAt);
  return {
    loc: locFor(path),
    ...(lastmod ? { lastmod } : {}),
    changefreq: opts.changefreq,
    priority: opts.priority,
  };
}

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Always the live shop host — GSC rejects localhost / vercel.app locs. */
function locFor(path: string): string {
  const base = CANONICAL_SITE_URL.replace(/\/$/, "");
  if (!path || path === "/") return `${base}/`;
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return encodeURI(`${base}${suffix}`);
}

function productsForOccasion(
  occasion: (typeof OCCASIONS)[number],
  products: SitemapProduct[],
): SitemapProduct[] {
  if (occasion.listing === "name-personalization") {
    return products.filter((product) => productSuitsNameGift(product));
  }
  return products.filter((product) => product.category === occasion.categoryId);
}

/** Indexable URLs. lastmod comes from product.updatedAt or a guide's publishedAt. */
export function staticSitemapEntries(
  products: SitemapProduct[] = [],
): SitemapEntry[] {
  const catalogUpdated = maxUpdatedAt(products);
  const pageCount = catalogPageCount(products.length);

  const staticEntries: SitemapEntry[] = [
    entry("/", { changefreq: "daily", priority: 1, updatedAt: catalogUpdated }),
    ...Array.from({ length: pageCount }, (_, index) => {
      const page = index + 1;
      const slice = products.slice(
        (page - 1) * CATALOG_PAGE_SIZE,
        page * CATALOG_PAGE_SIZE,
      );
      return entry(catalogPageHref(page), {
        changefreq: "daily",
        priority: page === 1 ? 0.95 : 0.5,
        updatedAt: maxUpdatedAt(slice),
      });
    }),
    entry("/custom", { changefreq: "weekly", priority: 0.9 }),
    entry(blogIndexPath(), {
      changefreq: "weekly",
      priority: 0.9,
      updatedAt: newestDate(
        giftGuidesNewestFirst().map((guide) => new Date(guide.publishedAt)),
      ),
    }),
    entry("/kontakt", { changefreq: "yearly", priority: 0.6 }),
    entry("/za-nas", { changefreq: "yearly", priority: 0.6 }),
    entry("/dostavka", { changefreq: "yearly", priority: 0.7 }),
    entry("/legal/terms", { changefreq: "yearly", priority: 0.3 }),
    entry("/legal/privacy", { changefreq: "yearly", priority: 0.3 }),
    entry("/legal/returns", { changefreq: "yearly", priority: 0.3 }),
  ];

  const occasionEntries: SitemapEntry[] = OCCASIONS.flatMap((occasion) => {
    const matching = productsForOccasion(occasion, products);
    if (!matching.length) return [];
    return [
      entry(occasionPath(occasion.slug), {
        changefreq: "weekly",
        priority: 0.9,
        updatedAt: maxUpdatedAt(matching),
      }),
    ];
  });

  const categoryEntries: SitemapEntry[] = CATEGORY_LANDINGS.flatMap(
    (landing) => {
      const matching = products.filter(
        (product) => product.category === landing.categoryId,
      );
      if (!matching.length) return [];
      return [
        entry(categoryLandingPath(landing.slug), {
          changefreq: "weekly",
          priority: 0.8,
          updatedAt: maxUpdatedAt(matching),
        }),
      ];
    },
  );

  const guideEntries: SitemapEntry[] = giftGuidesNewestFirst().map((guide) =>
    entry(giftGuidePath(guide.slug), {
      changefreq: "monthly",
      priority: 0.8,
      updatedAt: new Date(guide.publishedAt),
    }),
  );

  return [
    ...staticEntries,
    ...occasionEntries,
    ...categoryEntries,
    ...guideEntries,
  ];
}

async function loadSitemapProducts(): Promise<SitemapProduct[] | null> {
  try {
    const products = await Promise.race([
      prisma.product.findMany({
        where: { ...catalogProductWhere },
        select: {
          slug: true,
          updatedAt: true,
          category: true,
          name: true,
          description: true,
        },
        orderBy: { name: "asc" },
      }),
      new Promise<null>((resolve) =>
        setTimeout(() => resolve(null), PRODUCT_QUERY_MS),
      ),
    ]);
    if (!products) {
      console.warn(
        `[sitemap] product query timed out after ${PRODUCT_QUERY_MS}ms`,
      );
      return null;
    }
    return products.flatMap((product) => {
      const updatedAt = new Date(product.updatedAt);
      if (Number.isNaN(updatedAt.getTime())) return [];
      return [
        {
          slug: product.slug,
          updatedAt,
          category: product.category,
          name: product.name,
          description: product.description,
        },
      ];
    });
  } catch (err) {
    console.error("[sitemap] product query failed", err);
    return null;
  }
}

function productEntries(products: SitemapProduct[]): SitemapEntry[] {
  return products.map((product) =>
    entry(`/products/${product.slug}`, {
      changefreq: "weekly",
      priority: 0.8,
      updatedAt: product.updatedAt,
    }),
  );
}

function dedupe(entries: SitemapEntry[]): SitemapEntry[] {
  const seen = new Set<string>();
  return entries.filter((e) => {
    if (!e.loc || seen.has(e.loc)) return false;
    seen.add(e.loc);
    return true;
  });
}

/** Build sitemap entries for Google (studiobreza.eu absolute URLs). */
export async function buildSitemapEntries(): Promise<SitemapEntry[]> {
  try {
    const products = await loadSitemapProducts();
    if (!products) return dedupe(staticSitemapEntries());
    return dedupe([
      ...staticSitemapEntries(products),
      ...productEntries(products),
    ]);
  } catch (err) {
    console.error("[sitemap] build failed, serving static URLs only", err);
    return dedupe(staticSitemapEntries());
  }
}

export function entriesToSitemapXml(entries: SitemapEntry[]): string {
  const body = entries
    .map((e) => {
      const parts = [
        "  <url>",
        `    <loc>${xmlEscape(e.loc)}</loc>`,
        e.lastmod ? `    <lastmod>${xmlEscape(e.lastmod)}</lastmod>` : "",
        "  </url>",
      ].filter(Boolean);
      return parts.join("\n");
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
}

/** Google also accepts a plain-text sitemap (one URL per line). */
export function entriesToSitemapTxt(entries: SitemapEntry[]): string {
  return `${entries.map((e) => e.loc).join("\n")}\n`;
}
