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

export const contact = {
  title: 'Talk to our team',
  lead: 'Tell us your location and needs. We reply within one working day.',
  items: [
    { title: 'Phone / WhatsApp', text: '+880 1X XX XXX XXX' },
    { title: 'Email', text: 'hello@starlinkbangladesh.com' },
    { title: 'Office', text: 'Your address, Dhaka' },
  ],
};

export const footer = {
  copyright: '© 2026 starlinkbangladesh.com',
  note: 'Starlink is a trademark of SpaceX. Add your authorization or affiliation statement here.',
};
