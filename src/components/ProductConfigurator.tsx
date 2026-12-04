"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KIT_ENGRAVING_HINTS } from "@/data/catalog-kits";
import { IconCart } from "@/components/Icons";
import { calculateTemplatePrice, formatBgn } from "@/lib/pricing";
import { laserTypeLabel } from "@/lib/labels";
import {
  productExpectsEngravingText,
  stickyAddBlockedByEngraving,
} from "@/lib/sticky-engraving";
import { trackAddToCart } from "@/lib/tracking-client";

type Option = {
  id: string;
  label: string;
  sizeLabel: string;
  thicknessMm: number;
  laserType: string;
  priceModifier: number | string;
  material?: string;
  finish?: string;
  doubleSided?: boolean;
  materialLabel?: string;
  finishLabel?: string;
};

type Props = {
  productId: string;
  productSlug: string;
  productName: string;
  basePrice: number;
  options: Option[];
  gaMeasurementId?: string | null;
  engravingPlaceholder?: string;
  /** When true, empty engraving text blocks the mobile sticky add. */
  engravingRequired?: boolean;
};

const QTY_TIERS = [
  { minQty: 5, percentOff: 5 },
  { minQty: 10, percentOff: 10 },
  { minQty: 25, percentOff: 15 },
] as const;

export function ProductConfigurator({
  productId,
  productSlug,
  productName,
  basePrice,
  options,
  gaMeasurementId,
  engravingPlaceholder = "Име, инициали, кратко послание…",
  engravingRequired = false,
}: Props) {
  const router = useRouter();
  const engravingRef = useRef<HTMLInputElement>(null);
  const [optionId, setOptionId] = useState(options[0]?.id ?? "");
  const [engravingText, setEngravingText] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [rush, setRush] = useState(false);
  const [pending, setPending] = useState(false);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [engravingMessage, setEngravingMessage] = useState<string | null>(null);

  const expectsEngraving = productExpectsEngravingText(
    engravingPlaceholder,
    engravingRequired,
  );

  const selected = useMemo(
    () => options.find((o) => o.id === optionId) ?? options[0],
    [optionId, options],
  );

  const isKit = Boolean(KIT_ENGRAVING_HINTS[productSlug]);
  const qtyTiers = isKit ? [] : QTY_TIERS;

  const lineTotal = selected
    ? calculateTemplatePrice(
        basePrice,
        Number(selected.priceModifier),
        quantity,
        {
          rush,
          rushMultiplier: 1.5,
          doubleSided: Boolean(selected.doubleSided),
          quantityDiscounts: qtyTiers.map((t) => ({ ...t })),
        },
      )
    : basePrice;

  const activeTier = [...qtyTiers].reverse().find((t) => quantity >= t.minQty);

  function rejectEmptyEngraving() {
    const message =
      "Въведете текст за гравиране, преди да добавите в количката.";
    setEngravingMessage(message);
    setError(null);
    setAdded(false);
    const field = engravingRef.current;
    if (!field) return;
    field.focus({ preventScroll: true });
    field.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function addToCart(source: "form" | "sticky" = "form") {
    if (
      source === "sticky" &&
      stickyAddBlockedByEngraving({
        text: engravingText,
        expectsText: expectsEngraving,
      })
    ) {
      rejectEmptyEngraving();
      return;
    }
    setPending(true);
    setError(null);
    setEngravingMessage(null);
    setAdded(false);
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_template",
          productId,
          optionId: selected?.id,
          engravingText,
          quantity,
          rush,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const err = data?.error;
        const message =
          (typeof err === "string" && err) ||
          err?.formErrors?.[0] ||
          err?.fieldErrors?.optionId?.[0] ||
          err?.fieldErrors?.productId?.[0] ||
          "Грешка при добавяне";
        throw new Error(message);
      }
      void trackAddToCart({
        // Must match Facebook catalog `id` (= product.slug)
        contentId: productSlug,
        contentName: productName,
        value: lineTotal,
        quantity,
        gaId: gaMeasurementId,
      });
      setAdded(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Грешка");
    } finally {
      setPending(false);
    }
  }

  if (!selected) {
    return <p>Няма налични опции за този продукт.</p>;
  }

  const addLabel = pending ? "Добавяне…" : added ? "Добавено" : "Добави в количката";
  const addMobileLabel = pending ? "…" : added ? "Добавено" : "Добави";

  return (
    <>
      <div className="configurator">
        <h2>Конфигурация</h2>
        <p className="muted configurator-product-name">{productName}</p>

        <fieldset className="field">
          <legend>Вариант</legend>
          <div className="option-tiles" role="radiogroup" aria-label="Вариант на продукта">
            {options.map((o) => {
              const isSelected = o.id === optionId;
              return (
                <label
                  key={o.id}
                  className={`option-tile${isSelected ? " is-selected" : ""}`}
                >
                  <input
                    type="radio"
                    name="product-option"
                    value={o.id}
                    checked={isSelected}
                    onChange={() => setOptionId(o.id)}
                  />
                  <span className="option-tile-label">{o.label}</span>
                  <span className="option-tile-meta">
                    {o.sizeLabel} · {o.thicknessMm} мм
                  </span>
                  <span className="option-tile-price">
                    {formatBgn(basePrice + Number(o.priceModifier))}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="option-meta" aria-live="polite">
          <span>Размер: {selected.sizeLabel}</span>
          <span>Дебелина: {selected.thicknessMm} мм</span>
          <span>{laserTypeLabel[selected.laserType] ?? selected.laserType}</span>
          <span>Материал: {selected.materialLabel ?? selected.material}</span>
          <span>Финиш: {selected.finishLabel ?? selected.finish}</span>
          {selected.doubleSided ? <span>Двустранно</span> : null}
        </div>

        <label className="field" htmlFor="engraving-text">
          <span>Текст за гравиране</span>
          <input
            id="engraving-text"
            ref={engravingRef}
            className={engravingMessage ? "is-invalid" : undefined}
            value={engravingText}
            onChange={(e) => {
              setEngravingText(e.target.value);
              if (e.target.value.trim()) setEngravingMessage(null);
            }}
            placeholder={engravingPlaceholder}
            maxLength={200}
            aria-required={expectsEngraving || undefined}
            aria-invalid={engravingMessage ? true : undefined}
            aria-describedby={
              engravingMessage ? "engraving-text-error" : undefined
            }
          />
        </label>
        {engravingMessage ? (
          <p id="engraving-text-error" className="error engraving-error" role="alert">
            {engravingMessage}
          </p>
        ) : null}

        <div className="field">
          <span>Количество</span>
          <div className="qty-control">
            <button
              type="button"
              aria-label="Намали количество"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            >
              −
            </button>
            <input
              type="number"
              min={1}
              max={50}
              value={quantity}
              onChange={(e) =>
                setQuantity(Math.max(1, Math.min(50, Number(e.target.value) || 1)))
              }
              aria-label="Количество"
            />
            <button
              type="button"
              aria-label="Увеличи количество"
              onClick={() => setQuantity((q) => Math.min(50, q + 1))}
            >
              +
            </button>
          </div>
          {qtyTiers.length > 0 ? (
            <div className="qty-tiers" aria-label="Отстъпки за количество">
              {qtyTiers.map((tier) => (
                <span
                  key={tier.minQty}
                  className={`qty-tier${quantity >= tier.minQty ? " is-on" : ""}`}
                >
                  {tier.minQty}+ бр. −{tier.percentOff}%
                </span>
              ))}
            </div>
          ) : (
            <p className="muted" style={{ fontSize: "0.85rem" }}>
              Количеството е брой комплекти. Съставът се избира от варианта
              по-горе.
            </p>
          )}
          {activeTier ? (
            <span className="muted" style={{ fontSize: "0.85rem" }}>
              Приложена отстъпка −{activeTier.percentOff}%
            </span>
          ) : null}
        </div>

        <label className="radio">
          <input
            type="checkbox"
            checked={rush}
            onChange={(e) => setRush(e.target.checked)}
          />
          Ускорена изработка (+50%)
        </label>

        <p className="price-line desktop-price-line" aria-live="polite">
          Цена: <strong>{formatBgn(lineTotal)}</strong>
        </p>

        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}

        {added ? (
          <p className="cart-toast" role="status">
            Добавено в количката.{" "}
            <Link href="/cart">Към количката</Link>
          </p>
        ) : null}

        <button
          type="button"
          className="btn btn-primary configurator-submit"
          disabled={pending}
          onClick={() => addToCart("form")}
        >
          <IconCart size={18} aria-hidden />
          {addLabel}
        </button>
      </div>

      <div className="product-mobile-cta" aria-label="Добавяне в количката">
        {error || engravingMessage ? (
          <p className="error product-mobile-cta-error">
            {error ?? engravingMessage}
          </p>
        ) : null}
        {added ? (
          <p className="cart-toast product-mobile-cta-error" role="status">
            Добавено. <Link href="/cart">Количка</Link>
          </p>
        ) : null}
        <div className="product-mobile-cta-row">
          <div className="product-mobile-cta-price">
            <span className="muted">Общо</span>
            <strong>{formatBgn(lineTotal)}</strong>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            disabled={pending}
            onClick={() => addToCart("sticky")}
          >
            <IconCart size={18} aria-hidden />
            {addMobileLabel}
          </button>
        </div>
      </div>
    </>
  );
}
