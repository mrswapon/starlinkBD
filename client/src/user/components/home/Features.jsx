import Section from '@/user/components/ui/Section';
import Card, { CardGrid } from '@/user/components/ui/Card';
import { features } from '@/user/config/home';

export default function Features() {
  return (
    <Section id="business" title={features.title} lead={features.lead}>
      <CardGrid>
        {features.items.map((item) => (
          <Card key={item.title} title={item.title} text={item.text} />
        ))}
      </CardGrid>
    </Section>
  );
}
