/**
 * True when the text mentions a name (име / имена / името / именна…),
 * not when „име“ is only letters inside another word such as „симетричен“.
 */
export function mentionsEngravedName(text: string): boolean {
  return /(?:^|[^\p{Script=Cyrillic}])име/iu.test(text);
}

/** Existing catalog copy that offers engraving of a person's name. */
export function productSuitsNameGift(product: {
  name: string;
  description: string;
}): boolean {
  return (
    mentionsEngravedName(product.name) ||
    mentionsEngravedName(product.description)
  );
}
