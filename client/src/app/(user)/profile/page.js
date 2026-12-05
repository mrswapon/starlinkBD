import Section from '@/user/components/ui/Section';
import ProfileView from '@/user/components/profile/ProfileView';

export const metadata = { title: 'My profile | StarlinkBD' };

export default function ProfilePage() {
  return (
    <Section>
      <ProfileView />
    </Section>
  );
}
