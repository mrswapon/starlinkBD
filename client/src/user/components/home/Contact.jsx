'use client';

import Section from '@/user/components/ui/Section';
import SupportForm from './SupportForm';
import { useSettings } from '@/shared/services/contentService';
import ContactDetails from './ContactDetails';


// Support: contact details on the left, request form on the right (stacked on mobile)
export default function Contact() {
  const { settings } = useSettings();
  return (
    <Section id="support" title={settings.contactTitle} lead={settings.contactLead}>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <ContactDetails />

        <SupportForm />
      </div>
    </Section>
  );
}
