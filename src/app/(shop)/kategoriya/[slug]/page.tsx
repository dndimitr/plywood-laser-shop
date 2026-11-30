import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ConversionCtas } from "@/components/ConversionCtas";
import { ProductCard } from "@/components/ProductCard";
import { JsonLd } from "@/components/JsonLd";
import { prisma } from "@/lib/db";
import { catalogProductWhere } from "@/lib/catalog-where";
import {
  allCategoryLandingSlugs,
  categoryLandingBySlug,
  categoryLandingPath,
  CATEGORY_LANDINGS,
  type CategoryLanding,
} from "@/lib/category-landings";
import {
  absoluteUrl,
  breadcrumbJsonLd,
  buildPageMetadata,
  faqJsonLd,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return allCategoryLandingSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const landing = categoryLandingBySlug(slug);
  if (!landing) return { title: "Категория" };

  const products = await prisma.product.findMany({
    where: { ...catalogProductWhere, category: landing.categoryId },
    orderBy: { name: "asc" },
    take: 1,
  });

  return buildPageMetadata({
    title: landing.title,
    description: landing.description,
    path: categoryLandingPath(landing.slug),
    image: products[0]?.imageUrl ?? null,
    noIndex: products.length === 0,
  });
}

function collectionJsonLd(
  landing: CategoryLanding,
  products: Array<{ name: string; slug: string }>,
) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: landing.headline,
    description: landing.description,
    url: absoluteUrl(categoryLandingPath(landing.slug)),
    mainEntity: {
      "@type": "ItemList",
      itemListElement: products.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: absoluteUrl(`/products/${p.slug}`),
        name: p.name.replace(/\s+/g, " ").trim() || p.slug,
      })),
    },
  };
}

export default async function CategoryLandingPage({ params }: Props) {
  const { slug } = await params;
  const landing = categoryLandingBySlug(slug);
  if (!landing) notFound();

  const products = await prisma.product.findMany({
    where: { ...catalogProductWhere, category: landing.categoryId },
    orderBy: { name: "asc" },
  });

  const others = CATEGORY_LANDINGS.filter((c) => c.slug !== landing.slug);

  return (
    <div className="occasion-page">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Начало", path: "/" },
            { name: "Каталог", path: "/katalog" },
            {
              name: landing.navLabel.trim() || "Категория",
              path: categoryLandingPath(landing.slug),
            },
          ]),
          ...(landing.faqs?.length ? [faqJsonLd([...landing.faqs])] : []),
          collectionJsonLd(
            landing,
            products.map((p) => ({ name: p.name, slug: p.slug })),
          ),
        ]}
      />

      <section className="occasion-hero">
        <div className="container">
          <nav className="product-breadcrumb" aria-label="Навигация">
            <Link href="/">Начало</Link>
            <span aria-hidden>/</span>
            <Link href="/katalog">Каталог</Link>
            <span aria-hidden>/</span>
            <span>{landing.navLabel}</span>
          </nav>
          <h1 className="page-title">{landing.headline}</h1>
          <p className="section-lead occasion-intro">{landing.intro}</p>
          <ul className="occasion-bullets">
            {landing.bullets.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
          <ConversionCtas catalogHref="#kolekciya" catalogLabel="Виж каталога" />
          <p className="muted" style={{ marginTop: "0.85rem" }}>
            <Link href="/custom">Поръчка по ваш файл</Link>
          </p>
        </div>
      </section>

      {landing.sections?.length ? (
        <section className="section container">
          {landing.sections.map((section) => (
            <div key={section.heading}>
              <h2>{section.heading}</h2>
              <p className="section-lead">{section.body}</p>
            </div>
          ))}
          {landing.slug === "klyuchodarzhateli" ? (
            <p>
              <Link href="/products/klyuchodarzhatel-qr">
                Ключодържател с QR код
              </Link>
            </p>
          ) : null}
        </section>
      ) : null}

      <section id="kolekciya" className="section container occasion-catalog">
        <h2>
          {landing.collectionHeading ?? `Категория „${landing.navLabel}“`}
        </h2>
        <p className="section-lead">
          {products.length}{" "}
          {products.length === 1
            ? "модел"
            : products.length < 5
              ? "модела"
              : "модела"}{" "}
          с опция за персонализация — добавете име, дата или послание.
        </p>
        {products.length === 0 ? (
          <p className="muted">Скоро ще добавим модели в тази категория.</p>
        ) : (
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
                  badge: landing.navLabel,
                }}
              />
            ))}
          </div>
        )}
        <ConversionCtas catalogHref="/katalog" catalogLabel="Към целия каталог" />
      </section>

      {landing.faqs?.length ? (
        <section className="section section-alt">
          <div className="container">
            <h2>Често задавани въпроси</h2>
            <div className="faq">
              {landing.faqs.map((item) => (
                <details key={item.q}>
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="section container">
        <h2>Други категории</h2>
        <div className="occasion-chips">
          {others.map((c) => (
            <Link
              key={c.slug}
              href={categoryLandingPath(c.slug)}
              className="occasion-chip"
            >
              {c.navLabel}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
