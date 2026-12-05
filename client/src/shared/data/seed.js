// Starting content for the demo data store (what the website showed before the admin
// panel existed). In Phase 4 this becomes the database seed script.
// Shapes follow plan.md §5.

import { DEMO_PRODUCTS } from './demoProducts';

const T = '2026-12-01T00:00:00.000Z';

export const SEED = {
  version: 6,

  // Operations data (Phase 3). Empty here; sample data is generated in the
  // browser the first time the demo database is created (see opsSeed.js).
  customers: [],
  orders: [],
  supportRequests: [],
  admins: [],
  auditLogs: [],
  // Home page address → price: each check is a sales lead (Admin → Requests → Price checks)
  priceChecks: [],
  // New order / request / price check events: admin bell now, email + SMS in Phase 4
  alerts: [],
  // Customer notifications: order received / confirmed / completed / cancelled (website bell)
  notifications: [],
  // Who gets email / SMS alerts (Admin → Alerts). Used by the server in Phase 4.
  alertSettings: {
    emails: [],
    phones: [],
    events: { order: { email: true, sms: true }, request: { email: true, sms: false }, priceCheck: { email: true, sms: false } },
  },

  // Setup price shown on /pricing (Admin → Setup pricing). Amounts in ৳.
  // Travel: travelInside when the address mentions insideArea (or insideAreaBn), else travelOutside.
  pricing: {
    kit: 47500,
    installation: 3500,
    travelInside: 0,
    travelOutside: 1500,
    insideArea: 'Dhaka',
    insideAreaBn: 'ঢাকা',
    note: 'Our team confirms the final price for your address when they call you.',
    noteBn: 'আমাদের টিম কল করে আপনার ঠিকানার চূড়ান্ত দাম নিশ্চিত করবে।',
  },

  categories: [
    { id: 'c-kits', name: 'Kits', nameBn: 'কিট', slug: 'kits', sortOrder: 1 },
    { id: 'c-routers', name: 'Routers', nameBn: 'রাউটার', slug: 'routers', sortOrder: 2 },
    { id: 'c-mounts', name: 'Mounts', nameBn: 'মাউন্ট', slug: 'mounts', sortOrder: 3 },
    { id: 'c-accessories', name: 'Accessories', nameBn: 'আনুষঙ্গিক', slug: 'accessories', sortOrder: 4 },
  ],

  products: [
    { id: 'p1', slug: 'standard-kit', categoryId: 'c-kits', featured: true, stockQty: 24, status: 'published', sortOrder: 1, images: [],
      name: 'Standard Kit', price: 52000,
      description: 'Everything you need to get online: dish, router, cables and base. Best for homes and small offices.',
      highlights: ['Dish, router, 15 m cable and base', 'Setup in under 10 minutes', 'Works in rain and heat', '1-year local warranty'],
      nameBn: "স্ট্যান্ডার্ড কিট", descriptionBn: "অনলাইনে যেতে যা যা দরকার সব: ডিশ, রাউটার, ক্যাবল ও বেস। বাসা ও ছোট অফিসের জন্য সেরা।",
      highlightsBn: ["ডিশ, রাউটার, ১৫ মি. ক্যাবল ও বেস", "১০ মিনিটের কম সময়ে সেটআপ", "বৃষ্টি ও গরমে কাজ করে", "১ বছরের স্থানীয় ওয়ারেন্টি"] },
    { id: 'p2', slug: 'mini-kit', categoryId: 'c-kits', featured: true, stockQty: 12, status: 'published', sortOrder: 2, images: [],
      name: 'Mini Kit', price: 38000,
      description: 'Compact, backpack-sized dish with a built-in router. Ideal for travel, boats and field work.',
      highlights: ['Built-in Wi-Fi router', 'Runs on 12–48 V DC power', 'Fits in a backpack', '1-year local warranty'],
      nameBn: "মিনি কিট", descriptionBn: "ব্যাকপ্যাকে রাখার মতো ছোট ডিশ, ভেতরে রাউটার আছে। ভ্রমণ, নৌকা ও মাঠপর্যায়ের কাজের জন্য আদর্শ।",
      highlightsBn: ["বিল্ট-ইন ওয়াই-ফাই রাউটার", "১২–৪৮ ভোল্ট ডিসি পাওয়ারে চলে", "ব্যাকপ্যাকে এঁটে যায়", "১ বছরের স্থানীয় ওয়ারেন্টি"] },
    { id: 'p3', slug: 'business-kit', categoryId: 'c-kits', featured: true, stockQty: 0, status: 'published', sortOrder: 3, images: [],
      name: 'Business Kit', price: 145000,
      description: 'High-performance dish for factories, resorts and busy offices that need more speed and uptime.',
      highlights: ['Wider field of view', 'Better performance in heavy rain', 'Ethernet + Wi-Fi', 'Priority installation'],
      nameBn: "বিজনেস কিট", descriptionBn: "কারখানা, রিসোর্ট ও ব্যস্ত অফিসের জন্য উচ্চ ক্ষমতার ডিশ — বেশি স্পিড ও নিরবচ্ছিন্ন সংযোগ।",
      highlightsBn: ["আরও প্রশস্ত দৃষ্টিক্ষেত্র", "ভারী বৃষ্টিতে আরও ভালো পারফরম্যান্স", "ইথারনেট + ওয়াই-ফাই", "অগ্রাধিকার ভিত্তিতে ইনস্টলেশন"] },
    { id: 'p4', slug: 'mesh-router', categoryId: 'c-routers', featured: false, stockQty: 30, status: 'published', sortOrder: 4, images: [],
      name: 'Mesh Router', price: 14500,
      description: 'Add one more router to extend Wi-Fi to every room, floor or building on site.',
      highlights: ['Covers up to 300 m² extra', 'Pairs automatically', 'Wired or wireless backhaul'],
      nameBn: "মেশ রাউটার", descriptionBn: "আরেকটি রাউটার যোগ করে প্রতিটি রুম, তলা বা ভবনে ওয়াই-ফাই ছড়িয়ে দিন।",
      highlightsBn: ["অতিরিক্ত ৩০০ বর্গমিটার পর্যন্ত কভারেজ", "স্বয়ংক্রিয়ভাবে যুক্ত হয়", "তারযুক্ত বা তারবিহীন ব্যাকহল"] },
    { id: 'p5', slug: 'pipe-mount', categoryId: 'c-mounts', featured: false, stockQty: 40, status: 'published', sortOrder: 5, images: [],
      name: 'Pipe Mount', price: 4800,
      description: 'Secure the dish to an existing pole or pipe on a rooftop or tower.',
      highlights: ['Fits 30–60 mm pipes', 'Rust-proof steel', 'Includes bolts'],
      nameBn: "পাইপ মাউন্ট", descriptionBn: "ছাদ বা টাওয়ারের খুঁটি বা পাইপে ডিশটি শক্তভাবে লাগান।",
      highlightsBn: ["৩০–৬০ মিমি পাইপে লাগে", "মরিচারোধী স্টিল", "বোল্ট সহ"] },
    { id: 'p6', slug: 'wall-mount', categoryId: 'c-mounts', featured: false, stockQty: 35, status: 'published', sortOrder: 6, images: [],
      name: 'Wall Mount', price: 3900,
      description: 'Angled wall bracket for a clear view of the sky when you can’t use the roof.',
      highlights: ['Adjustable angle', 'Wind-rated', 'Includes wall plugs'],
      nameBn: "ওয়াল মাউন্ট", descriptionBn: "ছাদ ব্যবহার করা না গেলে আকাশ পরিষ্কার দেখার জন্য কোণযুক্ত দেয়াল ব্র্যাকেট।",
      highlightsBn: ["কোণ পরিবর্তনযোগ্য", "ঝড়ো বাতাস সহনশীল", "ওয়াল প্লাগ সহ"] },
    { id: 'p7', slug: 'cable-45m', categoryId: 'c-accessories', featured: false, stockQty: 50, status: 'published', sortOrder: 7, images: [],
      name: 'Cable 45 m', price: 6500,
      description: 'Longer weatherproof cable for when the dish is far from where you need Wi-Fi.',
      highlights: ['45 m length', 'UV- and water-resistant', 'Replaces the standard cable'],
      nameBn: "ক্যাবল ৪৫ মি.", descriptionBn: "ডিশ যেখানে ওয়াই-ফাই দরকার সেখান থেকে দূরে হলে লম্বা আবহাওয়ারোধী ক্যাবল।",
      highlightsBn: ["৪৫ মিটার লম্বা", "রোদ ও পানি প্রতিরোধী", "স্ট্যান্ডার্ড ক্যাবলের বদলে ব্যবহার করা যায়"] },
    { id: 'p8', slug: 'ethernet-adapter', categoryId: 'c-accessories', featured: false, stockQty: 60, status: 'published', sortOrder: 8, images: [],
      name: 'Ethernet Adapter', price: 2900,
      description: 'Connect wired devices, CCTV systems or your own router to the Starlink router.',
      highlights: ['Gigabit port', 'Plug and play', 'Great for offices and CCTV'],
      nameBn: "ইথারনেট অ্যাডাপ্টার", descriptionBn: "তারযুক্ত ডিভাইস, সিসিটিভি বা নিজের রাউটার স্টারলিংক রাউটারের সাথে যুক্ত করুন।",
      highlightsBn: ["গিগাবিট পোর্ট", "প্লাগ অ্যান্ড প্লে", "অফিস ও সিসিটিভির জন্য চমৎকার"] },
  ].map((p) => ({ ...p, createdAt: T, updatedAt: T })).concat(DEMO_PRODUCTS), // DEMO: remove .concat(...) to drop the 120 demo products

  // price: number (৳ per billing period) or null = "Contact us"
  plans: [
    { id: 'pl1', title: 'Home', titleBn: 'হোম', description: 'For families and remote work.', descriptionBn: 'পরিবার ও বাসা থেকে কাজের জন্য।', price: 4500, billingPeriod: 'month', ctaType: 'order',
      features: [], hardwareUpfront: 0, kitMonthly: 0, popular: false, status: 'published', sortOrder: 1 },
    { id: 'pl2', title: 'Business', titleBn: 'বিজনেস', description: 'Priority speeds for offices and shops.', descriptionBn: 'অফিস ও দোকানের জন্য অগ্রাধিকার স্পিড।', price: 9900, billingPeriod: 'month', ctaType: 'order',
      features: [], hardwareUpfront: 0, kitMonthly: 0, popular: false, status: 'published', sortOrder: 2 },
    { id: 'pl3', title: 'Fixed site', titleBn: 'নির্দিষ্ট স্থান', description: 'Dedicated service for factories, farms and resorts.', descriptionBn: 'কারখানা, খামার ও রিসোর্টের জন্য বিশেষ সেবা।', price: null, billingPeriod: 'month', ctaType: 'quote',
      features: [], hardwareUpfront: 0, kitMonthly: 0, popular: false, status: 'published', sortOrder: 3 },
  ].map((p) => ({ ...p, createdAt: T, updatedAt: T })),

  // images: uploaded pictures [{ url, alt }] shown as slides; none -> the `bg` gradient
  stories: [
    { id: 's1', title: 'Tea garden online in Sylhet', caption: 'A full estate office connected in one afternoon — no cables, no waiting.', titleBn: "সিলেটের চা বাগান এখন অনলাইনে", captionBn: "এক বিকেলেই পুরো এস্টেট অফিস সংযুক্ত — কোনো ক্যাবল নেই, অপেক্ষা নেই।", bg: 'linear-gradient(160deg,#1f6f5c 0%,#0f3b3a 55%,#0a1019 100%)' },
    { id: 's2', title: 'Free installation this month', caption: 'Order any Home or Business plan and our team installs it for free.', titleBn: "এই মাসে ফ্রি ইনস্টলেশন", captionBn: "যেকোনো হোম বা বিজনেস প্ল্যান অর্ডার করুন, আমাদের টিম বিনামূল্যে ইনস্টল করে দেবে।", bg: 'linear-gradient(160deg,#f5b94a 0%,#b0661f 50%,#2a1608 100%)' },
    { id: 's3', title: 'River ships stay connected', caption: 'Cargo vessels on the Meghna now keep crews and logistics online.', titleBn: "নদীপথের জাহাজও সংযুক্ত", captionBn: "মেঘনার মালবাহী জাহাজে এখন ক্রু ও লজিস্টিকস সবসময় অনলাইনে।", bg: 'linear-gradient(160deg,#3b6fb0 0%,#1b3558 55%,#0a1019 100%)' },
    { id: 's4', title: 'Resort in Cox’s Bazar', caption: 'Guests stream, video-call and work remotely right on the beach.', titleBn: "কক্সবাজারের রিসোর্ট", captionBn: "অতিথিরা সৈকতে বসেই স্ট্রিমিং, ভিডিও কল ও রিমোট কাজ করছেন।", bg: 'linear-gradient(160deg,#e07a4f 0%,#7a3550 55%,#151026 100%)' },
    { id: 's5', title: 'Set up your dish in 10 minutes', caption: 'Plug in, point at the sky, open the app. That is it.', titleBn: "১০ মিনিটে ডিশ সেটআপ করুন", captionBn: "প্লাগ ইন করুন, আকাশের দিকে তাক করুন, অ্যাপ খুলুন। ব্যস।", bg: 'linear-gradient(160deg,#7a6ee0 0%,#35306e 55%,#0a1019 100%)' },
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
    // Home first screen: big headline (left), checklist (one per line), question buttons (max 3)
    heroHeadline: 'Fast, affordable internet',
    heroPoints: 'Plug in and get online\nWorks in all weather\nUnlimited data\nDelivery anywhere in Bangladesh',
    heroQuestions: [
      { q: 'Which plan is right for me?', a: 'Residential is for a fixed home or office. Mobile (Roam) is for travel, boats and sites that move.\n\nNot sure? Start your order and our team will call you to help you choose.' },
      { q: 'How fast will my internet be?', a: 'Most customers get high-speed internet good for streaming, video calls and gaming. Speed depends on your location and plan.' },
      { q: 'How does setup work?', a: 'Place your order, our team calls you to confirm, and we deliver the kit. Plug it in, point it at the sky with a clear view, and you are online.' },
    ],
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
    // Bangla versions of the texts above (Admin → Site settings → বাংলা). Empty = English is shown.
    bn: {
      office: 'আপনার ঠিকানা, ঢাকা',
      hours: 'শনি – বৃহস্পতি, সকাল ৯:০০ – রাত ৮:০০',
      heroTitle: 'বাড়িতে',
      heroSubtitle: 'নির্ভরযোগ্য, উচ্চ-গতির হোম ইন্টারনেট।',
      setupPrompt: 'আমাদের মাধ্যমে অফিসিয়ালি স্টারলিংক সেটআপ করতে,',
      heroHeadline: 'দ্রুত, সাশ্রয়ী ইন্টারনেট',
      heroPoints: 'প্লাগ ইন করলেই চালু\nসব আবহাওয়ায় কাজ করে\nআনলিমিটেড ডেটা\nবাংলাদেশের যেকোনো স্থানে ডেলিভারি',
      heroQuestions: [
        { q: 'আমার জন্য কোন প্ল্যান সঠিক?', a: 'রেসিডেন্সিয়াল প্ল্যান নির্দিষ্ট বাসা বা অফিসের জন্য। মোবাইল (রোম) প্ল্যান ভ্রমণ, নৌকা ও স্থান বদলায় এমন সাইটের জন্য।\n\nনিশ্চিত নন? অর্ডার শুরু করুন, আমাদের টিম ফোন করে বেছে নিতে সাহায্য করবে।' },
        { q: 'আমি কত স্পিড পাব?', a: 'বেশিরভাগ গ্রাহক স্ট্রিমিং, ভিডিও কল ও গেমিংয়ের উপযোগী উচ্চ-গতির ইন্টারনেট পান। স্পিড আপনার অবস্থান ও প্ল্যানের উপর নির্ভর করে।' },
        { q: 'সেটআপ কীভাবে কাজ করে?', a: 'অর্ডার দিন, আমাদের টিম ফোন করে নিশ্চিত করবে, তারপর আমরা কিট পৌঁছে দেব। প্লাগ ইন করুন, খোলা আকাশের দিকে রাখুন — ব্যস, আপনি অনলাইনে।' },
      ],
      anywhereTitle: 'যেখানেই থাকুন না কেন',
      anywhereText: 'ভ্রমণ, ক্যাম্পিং, নৌবিহার এবং আরও অনেক কিছুর জন্য দ্রুত, নির্ভরযোগ্য ইন্টারনেট।',
      plansTitle: 'একটি প্ল্যান বেছে নিন',
      plansLead: 'আপনার বাসা, ব্যবসা বা সাইটের জন্য উপযুক্ত প্ল্যান বেছে নিন।',
      storiesTitle: 'গল্প',
      storiesLead: 'সারা বাংলাদেশে আমাদের টিমের ইনস্টলেশন, অফার ও খবর।',
      contactTitle: 'আমাদের টিমের সাথে কথা বলুন',
      contactLead: 'আপনার অবস্থান ও প্রয়োজন জানান। আমরা এক কর্মদিবসের মধ্যে উত্তর দিই।',
      shopTitle: 'দোকান',
      shopLead: 'কিট, রাউটার, মাউন্ট ও আনুষঙ্গিক পণ্য। বাংলাদেশের যেকোনো স্থানে ডেলিভারি ও ইনস্টলেশন।',
      orderInfo: '{days} দিনের মধ্যে ডেলিভারি।\nসেবা পেতে গ্রাহকদের পরিচয় সংক্রান্ত তথ্য ও ছবিসহ পরিচয়পত্রের একটি কপি জমা দিতে হবে।\n\nঅর্ডার দেওয়ার পর আমাদের টিম আপনাকে ফোন করে নিবন্ধন সম্পূর্ণ করতে বাকি তথ্য কীভাবে দেবেন তা জানিয়ে দেবে।',
      orderImportant: 'অনুগ্রহ করে মনে রাখুন, এই তথ্য না দিলে আপনার সেবা বন্ধ করে দেওয়া হবে।\n\n“যোগাযোগের তথ্য”-এ দেওয়া নাম অবশ্যই আপনার পরিচয়পত্রের নামের সাথে হুবহু মিলতে হবে।\nদ্রষ্টব্য: অর্ডার অবশ্যই বাংলাদেশের স্থানীয় ফোন নম্বর (+880) দিয়ে করতে হবে।',
      orderArea: 'বাংলাদেশের যেকোনো স্থানে',
      footerCopyright: '© ২০২৬ starlinkbangladesh.com',
      footerNote: 'স্টারলিংক স্পেসএক্স-এর একটি ট্রেডমার্ক। এখানে আপনার অনুমোদন বা অংশীদারিত্বের বিবৃতি যোগ করুন।',
      faqs: [
        { q: 'আমার অর্ডার কবে পাঠানো হবে?', a: 'প্রথমে আমাদের টিম ফোন করে আপনার অর্ডার নিশ্চিত করবে। এরপর বাংলাদেশের যেকোনো স্থানে ডেলিভারিতে প্রায় {days} দিন লাগে।' },
        { q: 'স্টারলিংক অর্ডার করতে কী লাগবে?', a: 'বাংলাদেশের স্থানীয় ফোন নম্বর (+880), আপনার ডেলিভারির ঠিকানা এবং ছবিসহ পরিচয়পত্র। অর্ডারের নাম অবশ্যই পরিচয়পত্রের নামের সাথে মিলতে হবে।' },
        { q: 'আমি কি অনলাইনে টাকা পরিশোধ করব?', a: 'না। ওয়েবসাইটে কোনো টাকা নেওয়া হয় না। ফোন করার সময় আমরা দাম ও আপনি কীভাবে পরিশোধ করতে চান তা নিশ্চিত করব।' },
      ],
    },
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
