// 120 DEMO products, only to preview the shop pagination.
// To remove: delete this file and its two uses in seed.js and demoDb.js
// (or delete them one by one in Admin → Products).

const T = '2026-12-01T00:00:00.000Z';
const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
const bnNum = (n) => String(n).replace(/\d/g, (d) => BN_DIGITS[d]);

const KINDS = [
  { categoryId: 'c-kits', name: 'Starlink Kit', nameBn: 'স্টারলিংক কিট', base: 36000 },
  { categoryId: 'c-routers', name: 'Wi-Fi Router', nameBn: 'ওয়াই-ফাই রাউটার', base: 7500 },
  { categoryId: 'c-mounts', name: 'Dish Mount', nameBn: 'ডিশ মাউন্ট', base: 2800 },
  { categoryId: 'c-accessories', name: 'Accessory', nameBn: 'আনুষঙ্গিক', base: 1200 },
];

export const DEMO_PRODUCTS = Array.from({ length: 120 }, (_, i) => {
  const n = i + 1;
  const kind = KINDS[i % KINDS.length];
  const no = String(n).padStart(3, '0');
  return {
    id: `demo-${no}`,
    slug: `demo-product-${no}`,
    categoryId: kind.categoryId,
    featured: false,
    stockQty: n % 9 === 0 ? 0 : 5 + (n % 20),
    status: 'published',
    sortOrder: 100 + n,
    images: [],
    name: `Demo ${kind.name} ${no}`,
    nameBn: `ডেমো ${kind.nameBn} ${bnNum(no)}`,
    price: kind.base + ((n * 370) % 9000),
    description: 'Demo product to preview the shop pages. Replace with real products in Admin → Products.',
    descriptionBn: 'দোকানের পেজ দেখার জন্য ডেমো পণ্য। Admin → Products থেকে আসল পণ্য দিন।',
    highlights: ['Demo product'],
    highlightsBn: ['ডেমো পণ্য'],
    createdAt: T,
    updatedAt: T,
  };
});
