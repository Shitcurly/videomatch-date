/** Primary app navigation (logged-in). */
export const APP_NAV = [
  { href: "/dashboard", label: "Atelier" },
  { href: "/discover", label: "Discover" },
  { href: "/matches", label: "Matches" },
  { href: "/messages", label: "Messages" },
  { href: "/themed-events", label: "Themed Events" },
  { href: "/bookings", label: "Bookings" },
  { href: "/profile", label: "Profile" },
  { href: "/settings", label: "Settings" },
] as const;

/** Core destinations for mobile bottom tab bar (thumb zone). */
export const APP_BOTTOM_NAV = [
  { href: "/dashboard", label: "Atelier" },
  { href: "/discover", label: "Discover" },
  { href: "/messages", label: "Messages" },
  { href: "/themed-events", label: "Themed Events" },
  { href: "/profile", label: "Profile" },
] as const;

export function isNavItemActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
