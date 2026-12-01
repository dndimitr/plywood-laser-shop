import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import {
  blogIndexPath,
  GIFT_GUIDES,
  giftGuideBySlug,
  giftGuidePath,
  giftGuidesNewestFirst,
} from "@/lib/gift-guides";
import {
  absoluteUrl,
  BRAND_MARK_PATH,
  breadcrumbJsonLd,
  buildPageMetadata,
  faqJsonLd,
  SITE_NAME,
} from "@/lib/seo";

export const dynamic = "force-static";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return GIFT_GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const guide = giftGuideBySlug(slug);
  if (!guide) return { title: "Статия" };
  return buildPageMetadata({
    title: guide.title,
    description: guide.description,
    path: giftGuidePath(guide.slug),
    image: guide.coverImage.src,
    type: "article",
  });
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const guide = giftGuideBySlug(slug);
  if (!guide) notFound();

  const others = giftGuidesNewestFirst()
    .filter((g) => g.slug !== guide.slug)
    .slice(0, 6);
  const coverUrl = absoluteUrl(guide.coverImage.src);

  return (
    <article className="container guide-article">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Начало", path: "/" },
            { name: "Блог", path: blogIndexPath() },
            { name: guide.headline, path: giftGuidePath(guide.slug) },
          ]),
          faqJsonLd(guide.faqs),
          {
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            headline: guide.headline,
            description: guide.description,
            datePublished: guide.publishedAt,
            dateModified: guide.updatedAt ?? guide.publishedAt,
            inLanguage: "bg-BG",
            mainEntityOfPage: {
              "@type": "WebPage",
              "@id": absoluteUrl(giftGuidePath(guide.slug)),
            },
            author: {
              "@type": "Organization",
              name: SITE_NAME,
            },
            publisher: {
              "@type": "Organization",
              name: SITE_NAME,
              logo: {
                "@type": "ImageObject",
                url: absoluteUrl(BRAND_MARK_PATH),
                width: 512,
                height: 512,
              },
            },
            image: [coverUrl, ...guide.gallery.map((g) => absoluteUrl(g.src))],
          },
        ]}
      />

      <nav className="product-breadcrumb" aria-label="Навигация">
        <Link href="/">Начало</Link>
        <span aria-hidden>/</span>
        <Link href={blogIndexPath()}>Блог</Link>
        <span aria-hidden>/</span>
        <span>{guide.relatedLabel}</span>
      </nav>

      <header className="guide-article-header">
        <p className="muted guide-article-date">
          Публикувано:{" "}
          <time dateTime={guide.publishedAt}>
            {new Date(guide.publishedAt).toLocaleDateString("bg-BG", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </time>
        </p>
        <h1 className="page-title">{guide.headline}</h1>
        <p className="section-lead">{guide.intro}</p>
        <div className="cta-row">
          <Link href={guide.relatedHref} className="btn btn-primary">
            Към {guide.relatedLabel}
          </Link>
          <Link href={blogIndexPath()} className="btn btn-ghost">
            Всички статии
          </Link>
        </div>
      </header>

      <figure className="guide-cover">
        <Image
          src={guide.coverImage.src}
          alt={guide.coverImage.alt}
          width={1024}
          height={1024}
          priority
          sizes="(max-width: 720px) 100vw, 720px"
          className="guide-cover-img"
        />
        <figcaption className="muted">{guide.coverImage.alt}</figcaption>
      </figure>

      <div className="guide-gallery" aria-label="Примери от колекцията">
        {guide.gallery.map((img) => (
          <figure key={img.src} className="guide-gallery-item">
            <Image
              src={img.src}
              alt={img.alt}
              width={512}
              height={512}
              sizes="(max-width: 720px) 33vw, 220px"
              className="guide-gallery-img"
            />
            <figcaption className="muted">{img.alt}</figcaption>
          </figure>
        ))}
      </div>

      <div className="guide-article-body">
        {guide.sections.map((section) => (
          <section key={section.heading} className="guide-section">
            <h2>{section.heading}</h2>
            <p>{section.body}</p>
            {section.image ? (
              <figure className="guide-section-figure">
                <Image
                  src={section.image.src}
                  alt={section.image.alt}
                  width={800}
                  height={800}
                  sizes="(max-width: 720px) 100vw, 640px"
                  className="guide-section-img"
                />
                <figcaption className="muted">{section.image.alt}</figcaption>
              </figure>
            ) : null}
          </section>
        ))}
        {guide.slug === "personalizirani-podaraci-s-gravirane" ? (
          <p>
            <Link href="/podaraci">Виж всички персонализирани подаръци</Link>
          </p>
        ) : null}
      </div>

      {guide.faqs.length > 0 ? (
        <section className="guide-faq">
          <h2>Често задавани въпроси</h2>
          <div className="faq">
            {guide.faqs.map((item) => (
              <details key={item.q}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      ) : null}

      <section className="guide-more">
        <h2>Още от блога</h2>
        <div className="occasion-chips">
          {others.map((g) => (
            <Link
              key={g.slug}
              href={giftGuidePath(g.slug)}
              className="occasion-chip"
            >
              {g.relatedLabel}
            </Link>
          ))}
        </div>
      </section>
    </article>
  );
}
