/**
 * Marketing nav uses in-page hashes on the home page only.
 * On any other route, bare hashes (e.g. "#salons") resolve relative to the
 * current URL and break navigation — always resolve to absolute paths.
 */

export type MarketingNavItem = {
  /** In-page anchor on `/` (e.g. "#salons") */
  hash: string;
  label: string;
  /** When set, always navigate here instead of a hash (e.g. "/salons") */
  route?: string;
};

export const MARKETING_HEADER_NAV: MarketingNavItem[] = [
  { hash: "#philosophy", label: "Philosophy" },
  { hash: "#how-it-works", label: "How it works" },
  { hash: "#salons", label: "Salons", route: "/salons" },
  { hash: "#trust", label: "Trust" },
];

export function resolveMarketingHref(
  pathname: string,
  item: MarketingNavItem,
): string {
  if (item.route) return item.route;
  if (pathname === "/") return item.hash;
  return `/${item.hash}`;
}

/** Footer / static links without pathname context */
export function marketingHref(hash: string, route?: string): string {
  if (route) return route;
  return `/${hash}`;
}
