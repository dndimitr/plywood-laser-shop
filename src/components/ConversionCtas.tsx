import Link from "next/link";
import { ContactLink } from "@/components/ContactLink";
import {
  getShopPhone,
  getShopPhoneHref,
  getShopViberHref,
} from "@/lib/shop-config";

type Props = {
  catalogHref?: string;
  catalogLabel?: string;
};

export function ConversionCtas({
  catalogHref = "#kolekciya",
  catalogLabel = "Виж каталога",
}: Props) {
  const phone = getShopPhone();
  return (
    <div className="cta-row" style={{ marginTop: "1.25rem" }}>
      <Link href={catalogHref} className="btn btn-primary">
        {catalogLabel}
      </Link>
      <ContactLink
        kind="phone"
        href={getShopPhoneHref()}
        className="btn btn-ghost"
        ariaLabel={`Бърза поръчка на ${phone}`}
      >
        Бърза поръчка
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
  );
}
