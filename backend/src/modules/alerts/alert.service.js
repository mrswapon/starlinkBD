// Team alerts on the admin side: the bell, "seen" marker, and who gets emails / SMS.
// (Alerts are CREATED by services/notify.js when an order / request / price check arrives.)
import { Alert } from './alert.model.js';
import { AlertSettings } from './alertSettings.model.js';
import { Admin } from '../admins/admin.model.js';
import { parseAlertSettingsForm } from './alert.validation.js';
import { smsEnabled } from '../../services/sms.js';
import { config } from '../../config/env.js';

const alertJson = (a) => ({
  id: String(a._id), type: a.type, title: a.title, detail: a.detail, href: a.href, channels: a.channels, createdAt: a.createdAt,
  // what was sent: [{ channel, status: queued|sent|failed, error }] (addresses kept out of the list)
  deliveries: (a.deliveries ?? []).map((d) => ({ channel: d.channel, status: d.status, error: d.error })),
});

const settingsJson = (s) => ({ emails: s.emails, phones: s.phones, events: s.events, updatedAt: s.updatedAt ?? null, smsEnabled: smsEnabled(), emailEnabled: config.mail.enabled });

export async function listAlerts(limit) {
  const items = await Alert.find().sort({ createdAt: -1 }).limit(limit);
  return items.map(alertJson);
}

// when this admin last opened the bell
export async function markSeen(adminId) {
  const seenAt = new Date();
  await Admin.updateOne({ _id: adminId }, { alertsSeenAt: seenAt });
  return seenAt;
}

export async function getSettings() {
  return settingsJson((await AlertSettings.findById('alerts')) ?? new AlertSettings());
}

export async function saveSettings(body) {
  const data = parseAlertSettingsForm(body);
  const doc = (await AlertSettings.findById('alerts')) ?? new AlertSettings({ _id: 'alerts' });
  doc.set(data);
  await doc.save();
  return settingsJson(doc);
}
