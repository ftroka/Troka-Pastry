import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from './api.js';

const AuthContext = createContext(null);
const CartContext = createContext(null);

export const useAuth = () => useContext(AuthContext);
export const useCart = () => useContext(CartContext);

function load(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => load('troka_user', null));

  const value = useMemo(() => ({
    user,
    isStaff: user?.role === 'ADMIN' || user?.role === 'STAFF',
    isAdmin: user?.role === 'ADMIN',
    async login(email, password) {
      const r = await api('/auth/login', { method: 'POST', body: { email, password }, auth: false });
      localStorage.setItem('troka_token', r.token);
      save('troka_user', { fullName: r.fullName, email: r.email, role: r.role });
      setUser({ fullName: r.fullName, email: r.email, role: r.role });
      return r;
    },
    async register(form) {
      const r = await api('/auth/register', { method: 'POST', body: form, auth: false });
      localStorage.setItem('troka_token', r.token);
      save('troka_user', { fullName: r.fullName, email: r.email, role: r.role });
      setUser({ fullName: r.fullName, email: r.email, role: r.role });
      return r;
    },
    logout() {
      try { localStorage.removeItem('troka_token'); localStorage.removeItem('troka_user'); } catch { /* ignore */ }
      setUser(null);
    },
  }), [user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => load('troka_cart', []));
  useEffect(() => { save('troka_cart', items); }, [items]);

  const value = useMemo(() => ({
    items,
    count: items.reduce((s, i) => s + i.quantity, 0),
    subtotal: items.reduce((s, i) => s + i.price * i.quantity, 0),
    add(product, qty = 1) {
      setItems((cur) => {
        const found = cur.find((i) => i.productId === product.id);
        if (found) return cur.map((i) => (i === found ? { ...i, quantity: Math.min(500, i.quantity + qty) } : i));
        return [...cur, { productId: product.id, name: product.name, price: Number(product.price), unit: product.unit || '', quantity: qty }];
      });
    },
    setQty(productId, quantity) {
      setItems((cur) => cur
        .map((i) => (i.productId === productId ? { ...i, quantity: Math.max(0, Math.min(500, quantity)) } : i))
        .filter((i) => i.quantity > 0));
    },
    clear() { setItems([]); },
  }), [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
