import Hero from '@/user/components/home/Hero';
import Plans from '@/user/components/home/Plans';
import Services from '@/user/components/home/Services';
import Stories from '@/user/components/home/Stories';
import Contact from '@/user/components/home/Contact';

export default function HomePage() {
  return (
    <>
      <Hero />
      <Plans />
      <Services />
      <Stories />
      <Contact />
    </>
  );
}
