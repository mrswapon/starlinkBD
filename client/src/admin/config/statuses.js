// Labels + badge tones for statuses (always shown as text, never color alone)
export const ORDER_STATUS = {
  pending: ['amber', 'Pending'],
  confirmed: ['blue', 'Confirmed'],
  shipped: ['blue', 'Shipped'],
  delivered: ['green', 'Delivered'],
  installed: ['green', 'Installed'],
  cancelled: ['red', 'Cancelled'],
};

export const PAYMENT_STATUS = { paid: ['green', 'Paid'], unpaid: ['gray', 'Unpaid'] };
export const PAYMENT_METHOD = { cod: 'Cash on delivery', bkash: 'bKash' };

export const REQUEST_STATUS = {
  support: { new: ['amber', 'New'], in_progress: ['blue', 'In progress'], resolved: ['green', 'Resolved'] },
  coverage: { new: ['amber', 'New'], contacted: ['blue', 'Contacted'], closed: ['gray', 'Closed'] },
};

export const ADMIN_STATUS = { active: ['green', 'Active'], invited: ['amber', 'Invited'], disabled: ['gray', 'Deactivated'] };

// "5 min ago", "3 h ago", "2 d ago", then a date
export function timeAgo(iso) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} d ago`;
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
