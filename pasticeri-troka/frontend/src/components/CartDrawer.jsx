import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useCart } from '../context.jsx';
import { lek } from '../api.js';

// Order panel on the right side of the page. It opens when the first product is added.
export default function CartDrawer() {
  const { items, count, subtotal, setQty, clear } = useCart();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const prevCount = useRef(count);

  useEffect(() => {
    // first product added: open the panel on wide screens (on phones only the small tab shows)
    if (prevCount.current === 0 && count > 0) setOpen(window.innerWidth >= 900);
    if (count === 0) setOpen(false);
    prevCount.current = count;
  }, [count]);

  const hidden = ['/shporta', '/hyr', '/regjistrohu'].includes(pathname);
  if (count === 0 || hidden) return null;

  if (!open) {
    return (
      <button className="cart-tab" onClick={() => setOpen(true)} aria-label="Hap porosinë">
        🛒 Porosia <span className="badge">{count}</span>
      </button>
    );
  }

  return (
    <aside className="cart-drawer" aria-label="Porosia juaj">
      <div className="cart-drawer-head">
        <strong>Porosia juaj</strong>
        <button onClick={() => setOpen(false)} aria-label="Mbyll">✕</button>
      </div>
      <div className="cart-drawer-body">
        {items.map((i) => (
          <div className="cd-row" key={i.productId}>
            <div className="cd-name">
              <strong>{i.name}</strong>
              <span className="muted">{lek(i.price)}{i.unit ? ` / ${i.unit}` : ''}</span>
            </div>
            <div className="qty">
              <button onClick={() => setQty(i.productId, i.quantity - 1)} aria-label="Pakëso">−</button>
              <span>{i.quantity}</span>
              <button onClick={() => setQty(i.productId, i.quantity + 1)} aria-label="Shto">+</button>
            </div>
            <div className="cd-line">{lek(i.price * i.quantity)}</div>
          </div>
        ))}
      </div>
      <div className="cart-drawer-foot">
        <div className="cart-total"><span>Nëntotali</span><strong>{lek(subtotal)}</strong></div>
        <Link to="/shporta" className="btn" onClick={() => setOpen(false)}>Vazhdo me porosinë</Link>
        <button className="link-btn" onClick={clear}>Zbraz porosinë</button>
      </div>
    </aside>
  );
}
