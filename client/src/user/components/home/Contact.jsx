import Section from '@/user/components/ui/Section';
import SupportForm from './SupportForm';
import { sections } from '@/user/config/home';
import ContactDetails from './ContactDetails';


// Support: contact details on the left, request form on the right (stacked on mobile)
export default function Contact() {
  return (
    <Section id="support" title={sections.contact.title} lead={sections.contact.lead}>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <ContactDetails />

        <SupportForm />
      </div>
    </Section>
  );
}
