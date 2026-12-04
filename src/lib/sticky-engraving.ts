/**
 * Sticky "Добави" gate. The product expects engraving text unless the
 * placeholder says the line is optional ("по желание"), or the caller
 * marks the field required. An empty expected field must not add to cart.
 */
export function productExpectsEngravingText(
  placeholder: string,
  required = false,
): boolean {
  if (required) return true;
  return !/по желание/i.test(placeholder);
}

export function stickyAddBlockedByEngraving(input: {
  text: string;
  expectsText: boolean;
}): boolean {
  return input.expectsText && input.text.trim().length === 0;
}
