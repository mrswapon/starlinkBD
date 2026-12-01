import Section from '@/user/components/ui/Section';
import Placeholder from '@/shared/components/Placeholder';

export const metadata = { title: 'My Profile | StarlinkBD' };

export default function Page() {
  return (
    <Section>
      <Placeholder title="My Profile" description="Logged-in user profile placeholder (protected later)." />
    </Section>
  );
}
