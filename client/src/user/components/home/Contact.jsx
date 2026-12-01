import Section from '@/user/components/ui/Section';
import Card, { CardGrid } from '@/user/components/ui/Card';
import { contact } from '@/user/config/home';

export default function Contact() {
  return (
    <Section id="support" title={contact.title} lead={contact.lead}>
      <CardGrid>
        {contact.items.map((item) => (
          <Card key={item.title} title={item.title} text={item.text} />
        ))}
      </CardGrid>
    </Section>
  );
}
