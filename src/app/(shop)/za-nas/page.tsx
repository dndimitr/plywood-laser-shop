import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import {
  FREE_SHIPPING_MIN_EUR,
  getShopPhone,
  PRODUCTION_LEAD,
} from "@/lib/shop-config";
import {
  breadcrumbJsonLd,
  buildPageMetadata,
  SITE_NAME,
  SITE_NAME_LEGAL,
} from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "За нас",
  description:
    "Studio Breza е онлайн магазин на ЛазерШперплат ЕООД — персонализирани подаръци от брезов шперплат с лазерно гравиране и доставка в България.",
  path: "/za-nas",
});

export default function AboutPage() {
  return (
    <div className="container section">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Начало", path: "/" },
          { name: "За нас", path: "/za-nas" },
        ])}
      />
      <nav className="product-breadcrumb" aria-label="Навигация">
        <Link href="/">Начало</Link>
        <span aria-hidden>/</span>
        <span>За нас</span>
      </nav>
      <h1 className="page-title">За нас</h1>
      <p className="section-lead">
        {SITE_NAME} е онлайн магазин на {SITE_NAME_LEGAL}. Правим
        персонализирани подаръци и украси от брезов шперплат — с лазерно
        гравиране и рязане.
      </p>

      <h2>Какво изработваме</h2>
      <p>
        Готови модели и изработка по ваш дизайн. Върху изделието може да има
        име, дата, инициали или кратко послание. Работим с брезов шперплат,
        най-често 3–4 мм според модела.
      </p>
      <p>
        Колекциите покриват сватба, новородено, кръщене, рожден ден, училище,
        Коледа и други поводи, както и ключодържатели, табели и декор за дома.
      </p>

      <h2>Как се поръчва</h2>
      <p>
        Поръчката е без регистрация. Избирате готов модел или качвате файл
        (SVG, PDF, PNG или JPG). Стандартната изработка е{" "}
        {PRODUCTION_LEAD.standardLabel} след потвърждение на макета. При близка
        дата може да заявите ускорена изработка за {PRODUCTION_LEAD.rushLabel}{" "}
        (+{PRODUCTION_LEAD.rushSurchargePercent}%).
      </p>

      <h2>Доставка и плащане</h2>
      <p>
        Доставяме с Еконт и Speedy в цяла България. Има и лично получаване без
        куриерска такса — адресът е на страницата{" "}
        <Link href="/kontakt">Контакт</Link>. Куриерската доставка е безплатна
        при поръчка над {FREE_SHIPPING_MIN_EUR} €. Плащане: наложен платеж или
        банков превод.
      </p>

      <h2>Контакт</h2>
      <p>
        Телефон {getShopPhone()}.{" "}
        <Link href="/kontakt">Страница за контакт</Link>
        {" · "}
        <Link href="/katalog">Каталог</Link>
        {" · "}
        <Link href="/dostavka">Доставка и плащане</Link>
      </p>
    </div>
  );
}
