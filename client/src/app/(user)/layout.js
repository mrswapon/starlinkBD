import Navbar from '@/user/components/Navbar';
import Footer from '@/user/components/Footer';
import Container from '@/shared/components/Container';

export default function UserLayout({ children }) {
  return (
    <>
      <Navbar />
      <main className="flex-1 py-8 sm:py-12">
        <Container>{children}</Container>
      </main>
      <Footer />
    </>
  );
}
