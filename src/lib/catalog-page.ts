/** Products per server-rendered catalog page. Keeps each listing document crawlable. */
export const CATALOG_PAGE_SIZE = 48;

export function catalogPageCount(
  total: number,
  pageSize = CATALOG_PAGE_SIZE,
): number {
  if (total <= 0) return 1;
  return Math.ceil(total / pageSize);
}

/** Crawlable catalog URL. Page 1 has no page query. Search stays on `q`. */
export function catalogPageHref(page: number, query = ""): string {
  const params = new URLSearchParams();
  const q = query.trim();
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/katalog?${qs}` : "/katalog";
}
