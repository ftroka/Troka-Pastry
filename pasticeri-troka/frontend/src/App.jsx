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

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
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
