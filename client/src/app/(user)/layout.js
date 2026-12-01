import Navbar from '@/user/components/Navbar';
import Footer from '@/user/components/Footer';
import CartDrawer from '@/user/components/cart/CartDrawer';

export default function UserLayout({ children }) {
  return (
    <>
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <CartDrawer />
    </>
  );
}
