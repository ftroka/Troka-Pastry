import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import ChatWidget from './components/ChatWidget.jsx';
import CartDrawer from './components/CartDrawer.jsx';
import Home from './pages/Home.jsx';
import Menu from './pages/Menu.jsx';
import Cart from './pages/Cart.jsx';
import Auth from './pages/Auth.jsx';
import MyOrders from './pages/MyOrders.jsx';
import Admin from './pages/Admin.jsx';
import { useAuth } from './context.jsx';

// New page: go to the top. Link with #anchor (e.g. "Rreth nesh"): scroll down to that section.
function ScrollToTop() {
  const { pathname, hash, key } = useLocation();
  useEffect(() => {
    if (hash) {
      const go = (behavior) => {
        const el = document.getElementById(decodeURIComponent(hash.slice(1)));
        if (el) el.scrollIntoView({ behavior, block: 'start' });
        return el;
      };
      const t1 = setTimeout(() => go('smooth'), 80);
      // the page may still be loading and grow taller: check once more and correct
      const t2 = setTimeout(() => {
        const el = document.getElementById(decodeURIComponent(hash.slice(1)));
        if (el && Math.abs(el.getBoundingClientRect().top) > 120) go('auto');
      }, 900);
      return () => { clearTimeout(t1); clearTimeout(t2); };
    }
    window.scrollTo(0, 0);
    return undefined;
  }, [pathname, hash, key]);
  return null;
}

function RequireLogin({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/hyr" replace />;
}

export default function App() {
  const { pathname } = useLocation();
  const inAdmin = pathname.startsWith('/admin');
  return (
    <>
      <ScrollToTop />
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/menuja" element={<Menu />} />
          <Route path="/shporta" element={<Cart />} />
          <Route path="/hyr" element={<Auth mode="login" />} />
          <Route path="/regjistrohu" element={<Auth mode="register" />} />
          <Route path="/porosite-e-mia" element={<RequireLogin><MyOrders /></RequireLogin>} />
          <Route path="/admin" element={<RequireLogin><Admin /></RequireLogin>} />
          <Route path="*" element={<div className="container section"><h1>Faqja nuk u gjet</h1></div>} />
        </Routes>
      </main>
      <Footer />
      {!inAdmin && <CartDrawer />}
      {!inAdmin && <ChatWidget />}
    </>
  );
}
