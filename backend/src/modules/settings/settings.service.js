// Site settings: one document (_id 'site') with every website text, FAQs,
// shipping fee and delivery days. Not saved yet → the model's defaults.
import { Settings } from './settings.model.js';
import { parseSettingsForm } from './settings.validation.js';

const toJson = (doc) => {
  const { id: _id, createdAt: _c, ...settings } = doc.toJSON();
  return settings;
};

export async function getSettings() {
  return toJson((await Settings.findById('site')) ?? new Settings());
}

export async function saveSettings(body) {
  const data = parseSettingsForm(body);
  const doc = (await Settings.findById('site')) ?? new Settings({ _id: 'site' });
  doc.set(data);
  await doc.save();
  return toJson(doc);
}
