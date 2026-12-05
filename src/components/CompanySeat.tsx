import { SITE_NAME_LEGAL } from "@/lib/seo";
import { getShopAddress } from "@/lib/shop-config";

/** Legal seat. Use only on the contact page and the legal pages. */
export function CompanySeat() {
  return (
    <section>
      <h2>Фирма</h2>
      <p className="muted">
        {SITE_NAME_LEGAL}
        <br />
        {getShopAddress()}
      </p>
    </section>
  );
}
