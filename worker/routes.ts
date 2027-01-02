export const MONITORS = [
  'business-financial-health-monitor',
  'loan-dscr-monitor',
  'cash-flow-monitor',
  'receivable-payable-monitor',
  'cma-bank-renewal-monitor',
  'monthly-mis-cfo-dashboard',
] as const;

const SUBS = new Set([
  'dashboard', 'login', 'signup', 'submit', 'payment-status',
  'loans', 'receivables', 'payables', 'actions', 'facilities', 'budget',
]);

/** Paths served by the compiled legacy React app (tools + admin). */
export function isLegacyRoute(pathname: string): boolean {
  const p = pathname.replace(/\/+$/, '') || '/';
  if (p === '/admin' || p.startsWith('/admin/')) return true;
  const [, first, second, ...rest] = p.split('/');
  return rest.length === 0 && (MONITORS as readonly string[]).includes(first) && !!second && SUBS.has(second);
}

/** Pages from when the site sold services. Keep in step with public/_redirects (tests check this). */
export const RETIRED: Record<string, string> = {
  '/services': '/courses',
  '/individuals': '/learn',
  '/business': '/resources',
  '/appointment': '/contact',
  '/privacy-policy': '/privacy',
  '/booking/success': '/contact',
  '/booking/failed': '/contact',
  ...Object.fromEntries(MONITORS.flatMap((m) => [[`/${m}`, '/resources'], [`/${m}/signup`, '/resources']])),
};

/** New address for a retired page, or null. Existing subscribers can still log in to their dashboards. */
export function retiredRedirect(pathname: string): string | null {
  return RETIRED[pathname.replace(/\/+$/, '') || '/'] ?? null;
}
