import Section from '@/user/components/ui/Section';
import Card, { CardGrid } from '@/user/components/ui/Card';
import { plans } from '@/user/config/home';

export default function Plans() {
  return (
    <Section id="plans" band title={plans.title} lead={plans.lead}>
      <CardGrid>
        {plans.items.map((plan) => (
          <Card key={plan.title} title={plan.title} text={plan.text}>
            <div className="mt-1.5 mb-2.5 text-[1.9rem] font-bold">{plan.price}</div>
            <a
              href={plan.href}
              className="mt-4 inline-block rounded-lg bg-acc px-[18px] py-2.5 font-semibold text-accink hover:brightness-[.94]"
            >
              {plan.cta}
            </a>
          </Card>
        ))}
      </CardGrid>
    </Section>
  );
}
