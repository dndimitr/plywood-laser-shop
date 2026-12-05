import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { formatBgn } from "@/lib/pricing";
import {
  FREE_SHIPPING_MIN_EUR,
  PRODUCTION_LEAD,
} from "@/lib/shop-config";
import { getCourierOptions } from "@/lib/shipping-settings";
import {
  breadcrumbJsonLd,
  buildPageMetadata,
  faqJsonLd,
} from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Доставка и плащане",
  description:
    "Доставка с Еконт и Speedy, безплатна над 50 €, лично получаване без куриерска такса. Плащане: наложен платеж или банков превод. Изработка 2–5 дни.",
  path: "/dostavka",
});

export default function DeliveryPage() {
  const couriers = getCourierOptions();
  const econt = couriers.find((courier) => courier.id === "ECONT");
  const speedy = couriers.find((courier) => courier.id === "SPEEDY");

  const faqs = [
    {
      q: "Кога е безплатна доставката?",
      a: `Куриерската доставка с Еконт или Speedy е безплатна при поръчка над ${FREE_SHIPPING_MIN_EUR} €. Под този праг таксата е ${econt ? formatBgn(econt.fee) : "по тарифа"} за Еконт и ${speedy ? formatBgn(speedy.fee) : "по тарифа"} за Speedy. Личното получаване е без куриерска такса.`,
    },
    {
      q: "Колко време отнема изработката?",
      a: `Стандартно ${PRODUCTION_LEAD.standardLabel} след потвърждение на макета. Ускорена изработка е ${PRODUCTION_LEAD.rushLabel} (+${PRODUCTION_LEAD.rushSurchargePercent}%). След това пратката тръгва с избрания куриер.`,
    },
    {
      q: "Как мога да получа поръчката?",
      a: "С Еконт, със Speedy или с лично получаване. Адресът за лично получаване е на страницата Контакт.",
    },
    {
      q: "Как се плаща?",
      a: "Наложен платеж при получаване или банков превод. Данните за превода се показват след като изпратите поръчката.",
    },
    {
      q: "Мога ли да върна персонализирано изделие?",
      a: "Персонализираните изделия се изработват по поръчка. Връщане без дефект обикновено не се прилага. При производствен брак пишете с номера на поръчката и снимки в рамките на 7 дни след получаване.",
    },
  ];

  return (
    <div className="container section">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Начало", path: "/" },
            { name: "Доставка и плащане", path: "/dostavka" },
          ]),
          faqJsonLd(faqs),
        ]}
      />
      <nav className="product-breadcrumb" aria-label="Навигация">
        <Link href="/">Начало</Link>
        <span aria-hidden>/</span>
        <span>Доставка и плащане</span>
      </nav>
      <h1 className="page-title">Доставка и плащане</h1>
      <p className="section-lead">
        Доставка в цяла България. Поръчката е без регистрация.
      </p>

      <h2>Срок</h2>
      <p>
        Стандартна изработка: {PRODUCTION_LEAD.standardLabel} след потвърждение
        на макета. Ускорена: {PRODUCTION_LEAD.rushLabel} (
        +{PRODUCTION_LEAD.rushSurchargePercent}% върху изделията).
      </p>

      <h2>Куриери</h2>
      <ul>
        <li>
          Еконт
          {econt ? ` — ${formatBgn(econt.fee)} под ${FREE_SHIPPING_MIN_EUR} €` : ""}
        </li>
        <li>
          Speedy
          {speedy
            ? ` — ${formatBgn(speedy.fee)} под ${FREE_SHIPPING_MIN_EUR} €`
            : ""}
        </li>
        <li>
          Лично получаване — без куриерска такса.{" "}
          <Link href="/kontakt">Адресът е на страницата Контакт</Link>
        </li>
      </ul>
      <p>
        Куриерската доставка е безплатна при поръчка над {FREE_SHIPPING_MIN_EUR}{" "}
        €.
      </p>

      <h2>Плащане</h2>
      <ul>
        <li>Наложен платеж при получаване</li>
        <li>Банков превод — данните за сметката се показват след поръчката</li>
      </ul>

      <h2>Рекламации</h2>
      <p>
        Персонализираните изделия се изработват по поръчка. Връщане без дефект
        обикновено не се прилага. При производствен брак се свържете с номера
        на поръчката и снимки в рамките на 7 дни след получаване.{" "}
        <Link href="/legal/returns">Рекламации и връщане</Link>
      </p>

      <h2>Често задавани въпроси</h2>
      <div className="faq">
        {faqs.map((item) => (
          <details key={item.q}>
            <summary>{item.q}</summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>

      <div className="cta-row" style={{ marginTop: "1.5rem" }}>
        <Link href="/katalog" className="btn btn-primary">
          Към каталога
        </Link>
        <Link href="/checkout" className="btn btn-ghost">
          Към поръчката
        </Link>
      </div>
    </div>
  );
}
