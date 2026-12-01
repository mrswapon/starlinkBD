// Home page content (from reference). Later: plans + contact come from the API (admin-managed).

export const hero = {
  title: 'Starlink for Bangladesh',
  subtitle: 'Reliable high-speed internet for homes, businesses and remote sites.',
};

export const features = {
  title: 'Internet that works where fiber doesn’t',
  lead: 'Factories, farms, resorts, ships and river-side offices: get a stable connection without waiting for cables to be laid.',
  items: [
    { title: 'Fast setup', text: 'Plug in, point at the sky and get online. Our team can install on site.' },
    { title: 'Covers remote areas', text: 'From Dhaka rooftops to the Chittagong Hill Tracts, Sundarbans and char lands.' },
    { title: 'Local support', text: 'Bangla and English help by phone, WhatsApp and email.' },
  ],
};

export const plans = {
  title: 'Choose a plan',
  lead: 'Example plans and prices. Replace them with your real offers.',
  items: [
    { title: 'Home', text: 'For families and remote work.', price: '৳ 0,000/mo', cta: 'Order', href: '#' },
    { title: 'Business', text: 'Priority speeds for offices and shops.', price: '৳ 0,000/mo', cta: 'Order', href: '#' },
    { title: 'Fixed site', text: 'Dedicated service for factories, farms and resorts.', price: 'Contact us', cta: 'Get a quote', href: '#support' },
  ],
};

// Stories / banners. Later: uploaded by admin (image file + title + caption), loaded from the API.
// `image` = uploaded picture URL; until then each story uses its `bg` gradient.
export const stories = {
  title: 'Stories',
  lead: 'Installations, offers and news from our team across Bangladesh.',
  items: [
    { id: 's1', tag: 'Installation', title: 'Tea garden online in Sylhet', caption: 'A full estate office connected in one afternoon — no cables, no waiting.', image: null, bg: 'linear-gradient(160deg,#1f6f5c 0%,#0f3b3a 55%,#0a1019 100%)' },
    { id: 's2', tag: 'Offer', title: 'Free installation this month', caption: 'Order any Home or Business plan and our team installs it for free.', image: null, bg: 'linear-gradient(160deg,#f5b94a 0%,#b0661f 50%,#2a1608 100%)' },
    { id: 's3', tag: 'Maritime', title: 'River ships stay connected', caption: 'Cargo vessels on the Meghna now keep crews and logistics online.', image: null, bg: 'linear-gradient(160deg,#3b6fb0 0%,#1b3558 55%,#0a1019 100%)' },
    { id: 's4', tag: 'Tourism', title: 'Resort in Cox’s Bazar', caption: 'Guests stream, video-call and work remotely right on the beach.', image: null, bg: 'linear-gradient(160deg,#e07a4f 0%,#7a3550 55%,#151026 100%)' },
    { id: 's5', tag: 'Guide', title: 'Set up your dish in 10 minutes', caption: 'Plug in, point at the sky, open the app. That is it.', image: null, bg: 'linear-gradient(160deg,#7a6ee0 0%,#35306e 55%,#0a1019 100%)' },
  ],
};

export const contact = {
  title: 'Talk to our team',
  lead: 'Tell us your location and needs. We reply within one working day.',
  items: [
    { title: 'Phone / WhatsApp', text: '+880 1X XX XXX XXX', icon: 'phone' },
    { title: 'Email', text: 'hello@starlinkbangladesh.com', icon: 'mail' },
    { title: 'Office', text: 'Your address, Dhaka', icon: 'pin' },
  ],
  hours: 'Sat – Thu, 9:00 am – 8:00 pm',
  planOptions: ['Home', 'Business', 'Fixed site', 'Not sure yet'],
};

export const footer = {
  copyright: '© 2026 starlinkbangladesh.com',
  note: 'Starlink is a trademark of SpaceX. Add your authorization or affiliation statement here.',
};
