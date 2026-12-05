import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { CatalogBrowser } from "@/components/CatalogBrowser";
import { JsonLd } from "@/components/JsonLd";
import { prisma } from "@/lib/db";
import { catalogProductWhere } from "@/lib/catalog-where";
import {
  CATALOG_PAGE_SIZE,
  catalogPageCount,
  catalogPageHref,
} from "@/lib/catalog-page";
import { categoryHref } from "@/lib/occasions";
import { navCategoryGroups } from "@/lib/shop-config";
import { breadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{ cat?: string; q?: string; page?: string }>;
};

function parsePage(raw: string | undefined): number {
  const parsed = Number.parseInt(raw ?? "1", 10);
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return parsed;
}

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const { cat, q, page: pageRaw } = await searchParams;
  const query = q?.trim() ?? "";
  const page = parsePage(pageRaw);
  if (query || cat?.trim()) {
    return buildPageMetadata({
      title: query ? `Търсене: ${query}` : "Каталог — филтър",
      description: query
        ? `Резултати от каталога за „${query}“.`
        : "Филтриран изглед на каталога.",
      path: query
        ? catalogPageHref(page, query)
        : `/katalog?cat=${encodeURIComponent(cat!.trim())}`,
      noIndex: true,
    });
  }
  return buildPageMetadata({
    title:
      page > 1
        ? `Каталог — страница ${page}`
        : "Каталог — персонализирани подаръци с гравиране",
    description:
      "Каталог с дървени подаръци с лазерно гравиране — име, надпис и лично послание. Ключодържатели, табели и украси с доставка в България.",
    path: catalogPageHref(page),
  });
}

export default async function KatalogPage({ searchParams }: Props) {
  const { cat, q, page: pageRaw } = await searchParams;
  const query = q?.trim() ?? "";
  if (cat?.trim() && !query) {
    const href = categoryHref(cat.trim());
    if (!href.includes("?cat=")) redirect(href);
  }
  const requestedPage = parsePage(pageRaw);
  const products = await prisma.product.findMany({
    where: { ...catalogProductWhere },
    orderBy: { name: "asc" },
  });
  const filtered = query
    ? products.filter((product) => {
        const hay = `${product.name} ${product.description}`.toLowerCase();
        return hay.includes(query.toLowerCase());
      })
    : products;
  const pageCount = catalogPageCount(filtered.length);
  const page = Math.min(requestedPage, pageCount);
  if (page !== requestedPage) {
    redirect(catalogPageHref(page, query));
  }
  const start = (page - 1) * CATALOG_PAGE_SIZE;
  const slice = filtered.slice(start, start + CATALOG_PAGE_SIZE);
  const counts = new Map<string, number>();
  for (const product of products) {
    counts.set(product.category, (counts.get(product.category) ?? 0) + 1);
  }
  const groups = navCategoryGroups()
    .map(({ group, categories }) => ({
      label: group.label,
      categories: categories
        .map((category) => ({
          id: category.id,
          label: category.label,
          count: counts.get(category.id) ?? 0,
          href: categoryHref(category.id),
        }))
        .filter((category) => category.count > 0),
    }))
    .filter((group) => group.categories.length > 0);

  return (
    <div className="catalog-page">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Начало", path: "/" },
          { name: "Каталог", path: "/katalog" },
        ])}
      />
      <section className="section container" style={{ paddingBottom: "1rem" }}>
        <nav className="product-breadcrumb" aria-label="Навигация">
          <Link href="/">Начало</Link>
          <span aria-hidden>/</span>
          <span>Каталог</span>
        </nav>
        <h1 className="page-title">Каталог</h1>
        <p className="section-lead">
          Готови модели по поводи, детска и Монтесори, дом, бизнес и аксесоари.
          Филтрирайте или търсете по име.
        </p>
      </section>

      <section
        id="katalog"
        className="section"
        style={{ paddingTop: 0, scrollMarginTop: "var(--header-h)" }}
      >
        <div className="container">
          <CatalogBrowser
            products={slice.map((p) => ({
              id: p.id,
              name: p.name,
              slug: p.slug,
              description: p.description,
              category: p.category ?? "other",
              basePrice: Number(p.basePrice),
              imageUrl: p.imageUrl,
            }))}
            groups={groups}
            page={page}
            pageCount={query ? catalogPageCount(filtered.length) : pageCount}
            query={query}
            total={products.length}
          />
        </div>
      </section>
    </div>
  );
}
