import { useEffect, useState } from 'react';
import { api, lek } from '../api.js';

export const STATUS_SQ = {
  NEW: 'E re', CONFIRMED: 'Konfirmuar', PREPARING: 'Në përgatitje',
  READY: 'Gati', DELIVERED: 'Dorëzuar', CANCELLED: 'Anuluar',
};

export default function MyOrders() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { api('/orders/mine').then(setOrders).catch((e) => setError(e.message)); }, []);

  return (
    <div className="container section narrow">
      <h1>Porositë e mia</h1>
      {error && <p className="error">{error}</p>}
      {orders && orders.length === 0 && <p className="muted">Nuk keni ende porosi.</p>}
      {orders?.map((o) => (
        <div className="card order" key={o.id}>
          <div className="order-head">
            <strong>#{o.id}</strong>
            <span className={`status ${o.status}`}>{STATUS_SQ[o.status]}</span>
          </div>
          <ul>{o.items.map((i) => <li key={i.id}>{i.quantity}{i.unit ? ` ${i.unit} ` : ' × '}{i.productName}</li>)}</ul>
          <p>
            Nëntotali: {lek(o.subtotal)}
            {o.deliveryFee != null ? ` · Transporti: ${lek(o.deliveryFee)}` : o.deliveryMethod === 'DELIVERY' ? ' · Transporti: do të caktohet' : ''}
          </p>
          <p><strong>Totali: {lek(o.total)}</strong></p>
        </div>
      ))}
    </div>
  );
}
