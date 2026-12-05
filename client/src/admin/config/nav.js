// Sidebar. Hrefs are RELATIVE to the secret admin base — build links with useAdminHref().
// `roles` limits an item to those roles; `phase` = when the module gets built (plan.md §7).
export const adminNav = [
  {
    group: 'Overview',
    items: [
      { label: 'Dashboard', href: '', icon: 'dashboard', exact: true, phase: 3 },
      { label: 'Earnings', href: '/earnings', icon: 'money', phase: 3 },
    ],
  },
  {
    group: 'Catalog',
    items: [
      { label: 'Products', href: '/products', icon: 'box', phase: 2 },
      { label: 'Categories', href: '/categories', icon: 'tag', phase: 2 },
    ],
  },
  {
    group: 'Website content',
    items: [
      { label: 'Plans', href: '/plans', icon: 'layers', phase: 2 },
      { label: 'Setup pricing', href: '/pricing', icon: 'money', phase: 3 },
      { label: 'Stories', href: '/stories', icon: 'image', phase: 2 },
      { label: 'Site settings', href: '/settings', icon: 'settings', phase: 2 },
    ],
  },
  {
    group: 'Operations',
    items: [
      { label: 'Orders', href: '/orders', icon: 'cart', phase: 3 },
      { label: 'Requests', href: '/requests', icon: 'inbox', phase: 3 },
      { label: 'Customers', href: '/customers', icon: 'users', phase: 3 },
    ],
  },
  {
    group: 'Administration',
    items: [
      { label: 'Admins', href: '/admins', icon: 'shield', roles: ['super_admin'], phase: 3 },
      { label: 'Alerts', href: '/alerts', icon: 'bell', roles: ['super_admin'], phase: 3 },
    ],
  },
];

const extra = { '/account': 'My account', '/ui-kit': 'UI kit' };

// Title for the topbar from a path relative to the admin base ('' = dashboard)
export function titleFor(relPath) {
  if (extra[relPath]) return extra[relPath];
  for (const g of adminNav) {
    for (const item of g.items) {
      if (item.exact ? relPath === item.href : relPath === item.href || relPath.startsWith(item.href + '/')) return item.label;
    }
  }
  return '';
}
