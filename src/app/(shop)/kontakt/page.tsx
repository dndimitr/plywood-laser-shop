import type { Metadata } from "next";
import Link from "next/link";
import { ContactLink } from "@/components/ContactLink";
import { JsonLd } from "@/components/JsonLd";
import {
  getShopAddress,
  getShopFacebookUrl,
  getShopPhone,
  getShopPhoneHref,
  getShopViberHref,
} from "@/lib/shop-config";
import { getMarketingSettings } from "@/lib/shop-settings";
import {
  absoluteUrl,
  breadcrumbJsonLd,
  buildPageMetadata,
  shopPostalAddressJsonLd,
  SITE_NAME,
  SITE_NAME_LEGAL,
} from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Контакт",
  description:
    "Контакт със Studio Breza (ЛазерШперплат ЕООД) във Варна: телефон 0883443361, Viber и адрес жк. Възраждане 4, № 76.",
  path: "/kontakt",
});

export default function ContactPage() {
  const phone = getShopPhone();
  const address = getShopAddress();
  const facebookUrl =
    getMarketingSettings().facebookPageUrl.trim() || getShopFacebookUrl();
  const mapsHref = `https://maps.google.com/?q=${encodeURIComponent(address)}`;

  return (
    <div className="container section">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Начало", path: "/" },
            { name: "Контакт", path: "/kontakt" },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "ContactPage",
            name: "Контакт",
            url: absoluteUrl("/kontakt"),
            mainEntity: {
              "@type": "Organization",
              name: SITE_NAME,
              legalName: SITE_NAME_LEGAL,
              telephone: phone,
              address: shopPostalAddressJsonLd(),
              url: absoluteUrl("/"),
              ...(facebookUrl ? { sameAs: [facebookUrl] } : {}),
            },
          },
        ]}
      />
      <nav className="product-breadcrumb" aria-label="Навигация">
        <Link href="/">Начало</Link>
        <span aria-hidden>/</span>
        <span>Контакт</span>
      </nav>
      <h1 className="page-title">Контакт</h1>
      <p className="section-lead">
        {SITE_NAME} ({SITE_NAME_LEGAL}) — лазерно гравиране във Варна и доставка
        в цяла България.
      </p>

      <h2>Телефон и Viber</h2>
      <p>
        <ContactLink kind="phone" href={getShopPhoneHref()}>
          {phone}
        </ContactLink>
      </p>
      <div className="cta-row" style={{ margin: "1rem 0 1.5rem" }}>
        <ContactLink
          kind="phone"
          href={getShopPhoneHref()}
          className="btn btn-primary"
          ariaLabel={`Обади се на ${phone}`}
        >
          Обади се
        </ContactLink>
        <ContactLink
          kind="viber"
          href={getShopViberHref()}
          className="btn btn-ghost"
          ariaLabel="Поръчай по Viber"
        >
          Поръчай по Viber
        </ContactLink>
      </div>

      <h2>Адрес</h2>
      <p>
        <a href={mapsHref} target="_blank" rel="noopener noreferrer">
          {address}
        </a>
      </p>
      <p className="muted">Лично получаване във Варна — след уговорен час.</p>

      <h2>Фирма</h2>
      <p>{SITE_NAME_LEGAL}</p>

      {facebookUrl ? (
        <>
          <h2>Facebook</h2>
          <p>
            <a href={facebookUrl} target="_blank" rel="noopener noreferrer">
              Страница на Studio Breza
            </a>
          </p>
        </>
      ) : null}

      <p style={{ marginTop: "1.5rem" }}>
        <Link href="/dostavka">Доставка и плащане</Link>
        {" · "}
        <Link href="/katalog">Каталог</Link>
      </p>
    </div>
  );
}
