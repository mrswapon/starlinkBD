// Setup price for the customer's address.
// DEMO numbers until the backend is ready. Phase 4: replace the body with
//   api(`/pricing/quote?address=${encodeURIComponent(address)}`)
// (the server works out the area, travel and installation cost).

// Link to the pricing page for an address
export const pricingHref = (address) => `/pricing?address=${encodeURIComponent(String(address).trim())}`;

const KIT = 47500; // dish, router, cables (demo)
const INSTALL = 3500; // professional installation (demo)
const TRAVEL_OUTSIDE_DHAKA = 1500; // demo travel fee

export async function getSetupQuote(address) {
  const place = String(address ?? '').trim();
  if (place.length < 3) throw new Error('ADDRESS_REQUIRED');

  // demo rule: no travel fee inside Dhaka
  const travel = /dhaka|ঢাকা/i.test(place) ? 0 : TRAVEL_OUTSIDE_DHAKA;
  const items = [
    { key: 'kit', label: 'Starlink kit (dish, router, cables)', amount: KIT },
    { key: 'install', label: 'Professional installation', amount: INSTALL },
    { key: 'travel', label: 'Travel to your location', amount: travel },
  ];
  return {
    address: place,
    demo: true,
    items,
    total: items.reduce((sum, i) => sum + i.amount, 0),
  };
}
