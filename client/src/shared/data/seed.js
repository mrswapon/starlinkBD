// Starting content for the demo data store (what the website showed before the admin
// panel existed). In Phase 4 this becomes the database seed script.
// Shapes follow plan.md §5.

const T = '2026-12-01T00:00:00.000Z';

export const SEED = {
  version: 3,

  // Operations data (Phase 3). Empty here; sample data is generated in the
  // browser the first time the demo database is created (see opsSeed.js).
  customers: [],
  orders: [],
  supportRequests: [],
  admins: [],
  auditLogs: [],

  categories: [
    { id: 'c-kits', name: 'Kits', slug: 'kits', sortOrder: 1 },
    { id: 'c-routers', name: 'Routers', slug: 'routers', sortOrder: 2 },
    { id: 'c-mounts', name: 'Mounts', slug: 'mounts', sortOrder: 3 },
    { id: 'c-accessories', name: 'Accessories', slug: 'accessories', sortOrder: 4 },
  ],

  products: [
    { id: 'p1', slug: 'standard-kit', categoryId: 'c-kits', featured: true, stockQty: 24, status: 'published', sortOrder: 1, images: [],
      name: 'Standard Kit', price: 52000,
      description: 'Everything you need to get online: dish, router, cables and base. Best for homes and small offices.',
      highlights: ['Dish, router, 15 m cable and base', 'Setup in under 10 minutes', 'Works in rain and heat', '1-year local warranty'] },
    { id: 'p2', slug: 'mini-kit', categoryId: 'c-kits', featured: true, stockQty: 12, status: 'published', sortOrder: 2, images: [],
      name: 'Mini Kit', price: 38000,
      description: 'Compact, backpack-sized dish with a built-in router. Ideal for travel, boats and field work.',
      highlights: ['Built-in Wi-Fi router', 'Runs on 12–48 V DC power', 'Fits in a backpack', '1-year local warranty'] },
    { id: 'p3', slug: 'business-kit', categoryId: 'c-kits', featured: true, stockQty: 0, status: 'published', sortOrder: 3, images: [],
      name: 'Business Kit', price: 145000,
      description: 'High-performance dish for factories, resorts and busy offices that need more speed and uptime.',
      highlights: ['Wider field of view', 'Better performance in heavy rain', 'Ethernet + Wi-Fi', 'Priority installation'] },
    { id: 'p4', slug: 'mesh-router', categoryId: 'c-routers', featured: false, stockQty: 30, status: 'published', sortOrder: 4, images: [],
      name: 'Mesh Router', price: 14500,
      description: 'Add one more router to extend Wi-Fi to every room, floor or building on site.',
      highlights: ['Covers up to 300 m² extra', 'Pairs automatically', 'Wired or wireless backhaul'] },
    { id: 'p5', slug: 'pipe-mount', categoryId: 'c-mounts', featured: false, stockQty: 40, status: 'published', sortOrder: 5, images: [],
      name: 'Pipe Mount', price: 4800,
      description: 'Secure the dish to an existing pole or pipe on a rooftop or tower.',
      highlights: ['Fits 30–60 mm pipes', 'Rust-proof steel', 'Includes bolts'] },
    { id: 'p6', slug: 'wall-mount', categoryId: 'c-mounts', featured: false, stockQty: 35, status: 'published', sortOrder: 6, images: [],
      name: 'Wall Mount', price: 3900,
      description: 'Angled wall bracket for a clear view of the sky when you can’t use the roof.',
      highlights: ['Adjustable angle', 'Wind-rated', 'Includes wall plugs'] },
    { id: 'p7', slug: 'cable-45m', categoryId: 'c-accessories', featured: false, stockQty: 50, status: 'published', sortOrder: 7, images: [],
      name: 'Cable 45 m', price: 6500,
      description: 'Longer weatherproof cable for when the dish is far from where you need Wi-Fi.',
      highlights: ['45 m length', 'UV- and water-resistant', 'Replaces the standard cable'] },
    { id: 'p8', slug: 'ethernet-adapter', categoryId: 'c-accessories', featured: false, stockQty: 60, status: 'published', sortOrder: 8, images: [],
      name: 'Ethernet Adapter', price: 2900,
      description: 'Connect wired devices, CCTV systems or your own router to the Starlink router.',
      highlights: ['Gigabit port', 'Plug and play', 'Great for offices and CCTV'] },
  ].map((p) => ({ ...p, createdAt: T, updatedAt: T })),

  // price: number (৳ per billing period) or null = "Contact us"
  plans: [
    { id: 'pl1', title: 'Home', description: 'For families and remote work.', price: 4500, billingPeriod: 'month', ctaType: 'order',
      features: [], hardwareUpfront: 0, kitMonthly: 0, popular: false, status: 'published', sortOrder: 1 },
    { id: 'pl2', title: 'Business', description: 'Priority speeds for offices and shops.', price: 9900, billingPeriod: 'month', ctaType: 'order',
      features: [], hardwareUpfront: 0, kitMonthly: 0, popular: false, status: 'published', sortOrder: 2 },
    { id: 'pl3', title: 'Fixed site', description: 'Dedicated service for factories, farms and resorts.', price: null, billingPeriod: 'month', ctaType: 'quote',
      features: [], hardwareUpfront: 0, kitMonthly: 0, popular: false, status: 'published', sortOrder: 3 },
  ].map((p) => ({ ...p, createdAt: T, updatedAt: T })),

  // images: uploaded pictures [{ url, alt }] shown as slides; none -> the `bg` gradient
  stories: [
    { id: 's1', title: 'Tea garden online in Sylhet', caption: 'A full estate office connected in one afternoon — no cables, no waiting.', bg: 'linear-gradient(160deg,#1f6f5c 0%,#0f3b3a 55%,#0a1019 100%)' },
    { id: 's2', title: 'Free installation this month', caption: 'Order any Home or Business plan and our team installs it for free.', bg: 'linear-gradient(160deg,#f5b94a 0%,#b0661f 50%,#2a1608 100%)' },
    { id: 's3', title: 'River ships stay connected', caption: 'Cargo vessels on the Meghna now keep crews and logistics online.', bg: 'linear-gradient(160deg,#3b6fb0 0%,#1b3558 55%,#0a1019 100%)' },
    { id: 's4', title: 'Resort in Cox’s Bazar', caption: 'Guests stream, video-call and work remotely right on the beach.', bg: 'linear-gradient(160deg,#e07a4f 0%,#7a3550 55%,#151026 100%)' },
    { id: 's5', title: 'Set up your dish in 10 minutes', caption: 'Plug in, point at the sky, open the app. That is it.', bg: 'linear-gradient(160deg,#7a6ee0 0%,#35306e 55%,#0a1019 100%)' },
  ].map((s, i) => ({ ...s, images: [], link: '', status: 'published', sortOrder: i + 1, createdAt: T, updatedAt: T })),

  settings: {
    phone: '+880 1X XX XXX XXX',
    email: 'hello@starlinkbangladesh.com',
    office: 'Your address, Dhaka',
    hours: 'Sat – Thu, 9:00 am – 8:00 pm',
    heroTitle: 'Home',
    heroSubtitle: 'Reliable, high-speed home internet.',
    footerCopyright: '© 2026 starlinkbangladesh.com',
    footerNote: 'Starlink is a trademark of SpaceX. Add your authorization or affiliation statement here.',
    // Orders (Admin → Site settings → Orders)
    shippingFee: 2800,
    deliveryDays: 5,
    // Home page cards (Admin → Site settings)
    setupPrompt: 'TO OFFICIALLY SET UP STARLINK THROUGH US,',
    anywhereTitle: 'Wherever you are',
    anywhereText: 'Fast, reliable internet for travel, camping, boating and much more.',
    // Section headings (Admin → Site settings)
    plansTitle: 'Choose a plan',
    plansLead: 'Pick the plan that fits your home, business or site.',
    storiesTitle: 'Stories',
    storiesLead: 'Installations, offers and news from our team across Bangladesh.',
    contactTitle: 'Talk to our team',
    contactLead: 'Tell us your location and needs. We reply within one working day.',
    shopTitle: 'Shop',
    shopLead: 'Kits, routers, mounts and accessories. Delivered and installed anywhere in Bangladesh.',
    // Order page notes. Blank line = new paragraph; {days} = delivery time
    orderInfo: 'Delivery in {days} days.\nCustomers are required to submit identifying information and a copy of a photo ID to receive service.\n\nAfter you place your order, our team will call you and explain how to provide the additional information to complete registration.',
    orderImportant: 'Please note, your service will be deactivated if this information is not provided.\n\nThe name under “Contact Information” must exactly match what is shown on your identification document.\nNote: Orders must be placed using a local Bangladesh phone number (+880).',
    orderArea: 'Anywhere in Bangladesh',
    // FAQ on the order + checkout pages. {days} = delivery time from the Orders settings
    faqs: [
      { q: 'When does my order ship?', a: 'Our team calls you to confirm your order first. After that, delivery takes about {days} days anywhere in Bangladesh.' },
      { q: 'What is needed to order Starlink?', a: 'A local Bangladesh phone number (+880), your delivery address and a photo ID. The name on your order must match your ID.' },
      { q: 'Do I pay online?', a: 'No. Nothing is charged on the website. We confirm the price and how you’d like to pay when we call you.' },
    ],
    updatedAt: T,
  },
};

// Gradients used for stories without an uploaded image
export const STORY_GRADIENTS = [
  'linear-gradient(160deg,#1f6f5c 0%,#0f3b3a 55%,#0a1019 100%)',
  'linear-gradient(160deg,#f5b94a 0%,#b0661f 50%,#2a1608 100%)',
  'linear-gradient(160deg,#3b6fb0 0%,#1b3558 55%,#0a1019 100%)',
  'linear-gradient(160deg,#e07a4f 0%,#7a3550 55%,#151026 100%)',
  'linear-gradient(160deg,#7a6ee0 0%,#35306e 55%,#0a1019 100%)',
];
