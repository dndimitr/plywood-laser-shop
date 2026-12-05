"use client";

import { useEffect, useId, useMemo, useState } from "react";
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { CATEGORIES, CATEGORY_GROUPS, categoryById } from "@/lib/shop-config";
import { catalogPageHref } from "@/lib/catalog-page";

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  basePrice: number | string;
  imageUrl: string | null;
};

export type CatalogCategoryLink = {
  id: string;
  label: string;
  count: number;
  href: string;
};

export type CatalogCategoryGroup = {
  label: string;
  categories: CatalogCategoryLink[];
};

function labelFor(id: string, links: CatalogCategoryLink[]) {
  return links.find((link) => link.id === id)?.label ?? id;
}

function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="product-grid">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={{
            name: product.name,
            slug: product.slug,
            description: product.description,
            basePrice: Number(product.basePrice),
            imageUrl: product.imageUrl,
            badge: categoryById(product.category)?.label,
          }}
        />
      ))}
    </div>
  );
}

export function CatalogBrowser({
  products,
  groups,
  page,
  pageCount,
  query,
  total,
}: {
  /** Current server-rendered page (or the current search page). */
  products: Product[];
  groups: CatalogCategoryGroup[];
  page: number;
  pageCount: number;
  query: string;
  total: number;
}) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const sheetTitleId = useId();
  const flatLinks = useMemo(
    () => groups.flatMap((group) => group.categories),
    [groups],
  );

  useEffect(() => {
    if (!filtersOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFiltersOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [filtersOpen]);

  const byCategory = useMemo(() => {
    const map = new Map<string, Product[]>();
    for (const product of products) {
      const key = product.category || "other";
      const list = map.get(key);
      if (list) list.push(product);
      else map.set(key, [product]);
    }
    return map;
  }, [products]);

  const orderedGroups = useMemo(() => {
    const ordered: { id: string; label: string; products: Product[] }[] =
      CATEGORIES.map((category) => ({
      id: category.id,
      label: category.label,
      products: byCategory.get(category.id) ?? [],
    })).filter((group) => group.products.length > 0);
    for (const [id, list] of byCategory) {
      if (!CATEGORIES.some((category) => category.id === id) && list.length) {
        ordered.push({
          id,
          label: labelFor(id, flatLinks),
          products: list,
        });
      }
    }
    return ordered;
  }, [byCategory, flatLinks]);

  return (
    <div className="catalog-browser">
      <div className="catalog-mobile-bar">
        <form action="/katalog" method="get" className="catalog-mobile-search">
          <label className="field">
            <span className="sr-only">Търсене</span>
            <input
              name="q"
              defaultValue={query}
              placeholder="Търсене…"
              aria-label="Търсене в каталога"
            />
          </label>
        </form>
        <button
          type="button"
          className="catalog-filter-btn"
          aria-expanded={filtersOpen}
          aria-controls="catalog-filter-sheet"
          onClick={() => setFiltersOpen(true)}
        >
          Категории
        </button>
      </div>

      <div className="catalog-desktop-bar">
        <form action="/katalog" method="get" className="catalog-toolbar">
          <label className="field" style={{ marginBottom: 0, flex: 1 }}>
            <span>Търсене</span>
            <input
              name="q"
              defaultValue={query}
              placeholder="Име или описание…"
            />
          </label>
          <button type="submit" className="btn btn-ghost">
            Търси
          </button>
        </form>
        <nav className="catalog-desktop-filters" aria-label="Категории в каталога">
          <div className="catalog-filter-row">
            <Link
              href="/katalog"
              className={!query && page === 1 ? "cat-chip is-active" : "cat-chip"}
            >
              Всички
              <span className="cat-chip-count">{total}</span>
            </Link>
          </div>
          {groups.map((group) => (
            <div key={group.label} className="catalog-filter-group">
              <p className="catalog-filter-label">{group.label}</p>
              <div className="catalog-cat-nav">
                {group.categories.map((category) => (
                  <Link key={category.id} href={category.href} className="cat-chip">
                    {category.label}
                    <span className="cat-chip-count">{category.count}</span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div
        className={`filter-sheet-backdrop${filtersOpen ? " is-open" : ""}`}
        aria-hidden={!filtersOpen}
        onClick={() => setFiltersOpen(false)}
      />
      <div
        id="catalog-filter-sheet"
        className={`filter-sheet${filtersOpen ? " is-open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={sheetTitleId}
        aria-hidden={!filtersOpen}
      >
        <div className="filter-sheet-handle" aria-hidden />
        <div className="filter-sheet-head">
          <h2 id={sheetTitleId}>Категории</h2>
          <button
            type="button"
            className="filter-sheet-close"
            onClick={() => setFiltersOpen(false)}
          >
            Готово
          </button>
        </div>
        <div className="filter-sheet-body">
          <Link href="/katalog" className="filter-sheet-all">
            Всички категории
            <span className="cat-chip-count">{total}</span>
          </Link>
          {groups.map((group) => (
            <div key={group.label} className="filter-sheet-group">
              <p className="catalog-filter-label">{group.label}</p>
              <div className="filter-sheet-chips">
                {group.categories.map((category) => (
                  <Link key={category.id} href={category.href} className="cat-chip">
                    {category.label}
                    <span className="cat-chip-count">{category.count}</span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {products.length === 0 ? (
        <p className="muted">Няма модели по избраните филтри.</p>
      ) : (
        <div className="catalog-groups">
          {CATEGORY_GROUPS.map((section) => {
            const sectionGroups = orderedGroups.filter((group) =>
              section.categoryIds.includes(
                group.id as (typeof section.categoryIds)[number],
              ),
            );
            if (!sectionGroups.length) return null;
            return (
              <div key={section.id} className="catalog-section">
                <h3 className="catalog-section-title">{section.label}</h3>
                {sectionGroups.map((group) => (
                  <section
                    key={group.id}
                    id={`cat-${group.id}`}
                    className="catalog-group"
                    aria-labelledby={`cat-title-${group.id}`}
                  >
                    <div className="catalog-group-head">
                      <h4 id={`cat-title-${group.id}`}>{group.label}</h4>
                      <span className="muted">
                        {group.products.length}{" "}
                        {group.products.length === 1 ? "модел" : "модела"}
                      </span>
                    </div>
                    <ProductGrid products={group.products} />
                  </section>
                ))}
              </div>
            );
          })}
          {orderedGroups
            .filter(
              (group) =>
                !CATEGORY_GROUPS.some((section) =>
                  section.categoryIds.includes(
                    group.id as (typeof section.categoryIds)[number],
                  ),
                ),
            )
            .map((group) => (
              <section
                key={group.id}
                id={`cat-${group.id}`}
                className="catalog-group"
                aria-labelledby={`cat-title-${group.id}`}
              >
                <div className="catalog-group-head">
                  <h3 id={`cat-title-${group.id}`}>{group.label}</h3>
                  <span className="muted">
                    {group.products.length}{" "}
                    {group.products.length === 1 ? "модел" : "модела"}
                  </span>
                </div>
                <ProductGrid products={group.products} />
              </section>
            ))}
        </div>
      )}

      {pageCount > 1 ? (
        <nav className="catalog-pagination" aria-label="Страници на каталога">
          {Array.from({ length: pageCount }, (_, index) => {
            const number = index + 1;
            const href = catalogPageHref(number, query);
            if (number === page) {
              return (
                <span
                  key={number}
                  className="cat-chip is-active"
                  aria-current="page"
                >
                  {number}
                </span>
              );
            }
            return (
              <Link key={number} href={href} className="cat-chip">
                {number}
              </Link>
            );
          })}
        </nav>
      ) : null}
    </div>
  );
}
