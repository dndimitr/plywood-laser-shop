import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ConversionCtas } from "@/components/ConversionCtas";
import { ProductCard } from "@/components/ProductCard";
import { JsonLd } from "@/components/JsonLd";
import { prisma } from "@/lib/db";
import { catalogProductWhere } from "@/lib/catalog-where";
import { productSuitsNameGift } from "@/lib/name-gifts";
import {
  allOccasionSlugs,
  OCCASION_RESERVED_PATHS,
  OCCASIONS,
  occasionBySlug,
  occasionPath,
  type OccasionDef,
} from "@/lib/occasions";
import {
  absoluteUrl,
  breadcrumbJsonLd,
  buildPageMetadata,
  faqJsonLd,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ occasion: string }> };

export function generateStaticParams() {
  return allOccasionSlugs().map((occasion) => ({ occasion }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { occasion: slug } = await params;
  if (OCCASION_RESERVED_PATHS.has(slug)) return { title: "Страница" };
  const occasion = occasionBySlug(slug);
  if (!occasion) return { title: "Повод" };

  const products = await loadOccasionProducts(occasion);
  const preview = products.slice(0, 1);

  return buildPageMetadata({
    title: occasion.title,
    description: occasion.description,
    path: occasionPath(occasion.slug),
    image: preview[0]?.imageUrl ?? null,
    noIndex: products.length === 0,
  });
}

async function loadOccasionProducts(occasion: OccasionDef) {
  if (occasion.listing === "name-personalization") {
    const rows = await prisma.product.findMany({
      where: { ...catalogProductWhere },
      orderBy: { name: "asc" },
    });
    return rows.filter((product) =>
      productSuitsNameGift({
        name: product.name,
        description: product.description,
      }),
    );
  }
  return prisma.product.findMany({
    where: { ...catalogProductWhere, category: occasion.categoryId },
    orderBy: { name: "asc" },
  });
}

function itemListJsonLd(
  occasion: OccasionDef,
  products: Array<{ name: string; slug: string }>,
) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: occasion.headline,
    description: occasion.description,
    url: absoluteUrl(occasionPath(occasion.slug)),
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

export default async function OccasionPage({ params }: Props) {
  const { occasion: slug } = await params;
  if (OCCASION_RESERVED_PATHS.has(slug)) notFound();
  const occasion = occasionBySlug(slug);
  if (!occasion) notFound();

  const products = await loadOccasionProducts(occasion);

  const others = OCCASIONS.filter((o) => o.slug !== occasion.slug);
  const leadSections = occasion.sections?.filter((section) => section.lead) ?? [];
  const bodySections =
    occasion.sections?.filter((section) => !section.lead) ?? [];

  return (
    <div className="occasion-page">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Начало", path: "/" },
            { name: "Поводи", path: "/katalog" },
            { name: occasion.navLabel, path: occasionPath(occasion.slug) },
          ]),
          faqJsonLd(occasion.faqs),
          itemListJsonLd(
            occasion,
            products.map((p) => ({ name: p.name, slug: p.slug })),
          ),
        ]}
      />

      <section className="occasion-hero occasion-hero--fold">
        <div className="container">
          <nav className="product-breadcrumb" aria-label="Навигация">
            <Link href="/">Начало</Link>
            <span aria-hidden>/</span>
            <Link href="/katalog">Каталог</Link>
            <span aria-hidden>/</span>
            <span>{occasion.navLabel}</span>
          </nav>
          <h1 className="page-title">{occasion.headline}</h1>
          <p className="section-lead occasion-intro occasion-intro-hero">
            {occasion.intro}
          </p>
          {occasion.deadlineNote ? (
            <p className="occasion-deadline">{occasion.deadlineNote}</p>
          ) : null}
        </div>
      </section>

      <section
        id="kolekciya"
        className="container occasion-catalog occasion-catalog-first"
      >
        <h2>{occasion.collectionHeading ?? `Колекция „${occasion.navLabel}“`}</h2>
        {products.length === 0 ? (
          <p className="muted">Скоро ще добавим модели в тази колекция.</p>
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
                  badge: occasion.navLabel,
                }}
              />
            ))}
          </div>
        )}
      </section>

      <section className="section container occasion-details">
        <p className="section-lead occasion-intro-full">{occasion.intro}</p>
        {leadSections.map((section) => (
          <div key={section.heading}>
            <h2>{section.heading}</h2>
            <p className="section-lead">{section.body}</p>
          </div>
        ))}
        <ul className="occasion-bullets">
          {occasion.bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
        <ConversionCtas catalogHref="#kolekciya" catalogLabel="Виж каталога" />
        <p className="muted" style={{ marginTop: "0.85rem" }}>
          <Link href="/custom">Поръчка по ваш файл</Link>
        </p>
        {bodySections.map((section) => (
          <div key={section.heading}>
            <h2>{section.heading}</h2>
            <p className="section-lead">{section.body}</p>
          </div>
        ))}
        {occasion.slug === "koleda" ? (
          <p>
            <Link href="/podaraci">Виж всички персонализирани подаръци</Link>
          </p>
        ) : null}
        <p className="section-lead">
          {products.length}{" "}
          {products.length === 1
            ? "модел"
            : products.length < 5
              ? "модела"
              : "модела"}{" "}
          с опция за персонализация — изберете и добавете име, дата или послание.
        </p>
        <ConversionCtas catalogHref="/katalog" catalogLabel="Към целия каталог" />
      </section>

      <section className="section section-alt">
        <div className="container">
          <h2>Често задавани въпроси</h2>
          <div className="faq">
            {occasion.faqs.map((item) => (
              <details key={item.q}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="section container">
        <h2>Други поводи</h2>
        <p className="section-lead">
          Разгледайте още колекции за празници и лични поводи.
        </p>
        <div className="occasion-chips">
          {others.map((o) => (
            <Link
              key={o.slug}
              href={occasionPath(o.slug)}
              className="occasion-chip"
            >
              {o.navLabel}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
