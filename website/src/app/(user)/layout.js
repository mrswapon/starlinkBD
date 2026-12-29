import Navbar from '@/user/components/Navbar';
import Footer from '@/user/components/Footer';
import CartDrawer from '@/user/components/cart/CartDrawer';
import UserI18n from '@/user/i18n/UserI18n';

export default function UserLayout({ children }) {
  return (
    <UserI18n>
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <CartDrawer />
    </UserI18n>
  );
}
