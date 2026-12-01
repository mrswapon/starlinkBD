// Shop products. Later: created by admin (image upload, name, description, price, stock)
// and loaded from the API (GET /api/v1/products, GET /api/v1/products/:slug).
// `image` = uploaded picture URL; until then the card shows an illustrated placeholder.

export const shop = {
  title: 'Shop',
  lead: 'Kits, routers, mounts and accessories. Delivered and installed anywhere in Bangladesh.',
};

export const categories = [
  { id: 'all', label: 'All' },
  { id: 'kits', label: 'Kits' },
  { id: 'routers', label: 'Routers' },
  { id: 'mounts', label: 'Mounts' },
  { id: 'accessories', label: 'Accessories' },
];

export const products = [
  {
    id: 'p1', slug: 'standard-kit', category: 'kits', featured: true, inStock: true, image: null,
    name: 'Standard Kit',
    description: 'Everything you need to get online: dish, router, cables and base. Best for homes and small offices.',
    price: 52000,
    highlights: ['Dish, router, 15 m cable and base', 'Setup in under 10 minutes', 'Works in rain and heat', '1-year local warranty'],
  },
  {
    id: 'p2', slug: 'mini-kit', category: 'kits', featured: true, inStock: true, image: null,
    name: 'Mini Kit',
    description: 'Compact, backpack-sized dish with a built-in router. Ideal for travel, boats and field work.',
    price: 38000,
    highlights: ['Built-in Wi-Fi router', 'Runs on 12–48 V DC power', 'Fits in a backpack', '1-year local warranty'],
  },
  {
    id: 'p3', slug: 'business-kit', category: 'kits', featured: true, inStock: false, image: null,
    name: 'Business Kit',
    description: 'High-performance dish for factories, resorts and busy offices that need more speed and uptime.',
    price: 145000,
    highlights: ['Wider field of view', 'Better performance in heavy rain', 'Ethernet + Wi-Fi', 'Priority installation'],
  },
  {
    id: 'p4', slug: 'mesh-router', category: 'routers', inStock: true, image: null,
    name: 'Mesh Router',
    description: 'Add one more router to extend Wi-Fi to every room, floor or building on site.',
    price: 14500,
    highlights: ['Covers up to 300 m² extra', 'Pairs automatically', 'Wired or wireless backhaul'],
  },
  {
    id: 'p5', slug: 'pipe-mount', category: 'mounts', inStock: true, image: null,
    name: 'Pipe Mount',
    description: 'Secure the dish to an existing pole or pipe on a rooftop or tower.',
    price: 4800,
    highlights: ['Fits 30–60 mm pipes', 'Rust-proof steel', 'Includes bolts'],
  },
  {
    id: 'p6', slug: 'wall-mount', category: 'mounts', inStock: true, image: null,
    name: 'Wall Mount',
    description: 'Angled wall bracket for a clear view of the sky when you can’t use the roof.',
    price: 3900,
    highlights: ['Adjustable angle', 'Wind-rated', 'Includes wall plugs'],
  },
  {
    id: 'p7', slug: 'cable-45m', category: 'accessories', inStock: true, image: null,
    name: 'Cable 45 m',
    description: 'Longer weatherproof cable for when the dish is far from where you need Wi-Fi.',
    price: 6500,
    highlights: ['45 m length', 'UV- and water-resistant', 'Replaces the standard cable'],
  },
  {
    id: 'p8', slug: 'ethernet-adapter', category: 'accessories', inStock: true, image: null,
    name: 'Ethernet Adapter',
    description: 'Connect wired devices, CCTV systems or your own router to the Starlink router.',
    price: 2900,
    highlights: ['Gigabit port', 'Plug and play', 'Great for offices and CCTV'],
  },
];

export const formatPrice = (bdt) => `৳ ${new Intl.NumberFormat('en-IN').format(bdt)}`;
export const getProduct = (slug) => products.find((p) => p.slug === slug);
export const categoryLabel = (id) => categories.find((c) => c.id === id)?.label ?? id;
