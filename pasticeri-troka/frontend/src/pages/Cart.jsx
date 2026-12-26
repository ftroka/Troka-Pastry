import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, useCart } from '../context.jsx';
import { api, lek } from '../api.js';

const AREAS = ['Ballsh', 'Mallakastër (fshatrat përreth)', 'Fier', 'Patos', 'Roskovec', 'Tjetër (shkruani në shënime)'];

export default function Cart() {
  const { items, subtotal, setQty, clear } = useCart();
  const { user } = useAuth();
  const [form, setForm] = useState({
    customerName: user?.fullName || '', phone: '', deliveryMethod: 'PICKUP',
    area: AREAS[0], address: '', paymentMethod: 'CASH', wantedDate: '', note: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const today = new Date().toISOString().slice(0, 10);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const body = {
        customerName: form.customerName,
        phone: form.phone,
        deliveryMethod: form.deliveryMethod,
        area: form.deliveryMethod === 'DELIVERY' ? form.area : null,
        address: form.deliveryMethod === 'DELIVERY' ? form.address : null,
        paymentMethod: form.paymentMethod,
        wantedDate: form.wantedDate || null,
        note: form.note || null,
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      };
      const order = await api('/orders', { method: 'POST', body });
      clear();
      setDone(order);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="container section narrow center">
        <h1>Faleminderit! 🎉</h1>
        <p>Porosia juaj <strong>#{done.id}</strong> u pranua.</p>
        <p>Do t'ju telefonojmë së shpejti në <strong>{done.phone}</strong> për ta konfirmuar
          {done.deliveryMethod === 'DELIVERY' && ' dhe për të rënë dakord për çmimin e transportit'}.</p>
        <p className="muted">Nëse keni nxitim, na telefononi në +355 69 250 4646.</p>
        <Link to="/menuja" className="btn">Kthehu te menuja</Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container section narrow center">
        <h1>Shporta është bosh</h1>
        <Link to="/menuja" className="btn">Shiko menunë</Link>
      </div>
    );
  }

  return (
    <div className="container section cart-layout">
      <div>
        <h1>Shporta</h1>
        <div className="card">
          {items.map((i) => (
            <div className="cart-row" key={i.productId}>
              <div><strong>{i.name}</strong><div className="muted">{lek(i.price)}{i.unit ? ` / ${i.unit}` : ''}</div></div>
              <div className="qty">
                <button onClick={() => setQty(i.productId, i.quantity - 1)} aria-label="Pakëso">−</button>
                <span>{i.quantity}</span>
                <button onClick={() => setQty(i.productId, i.quantity + 1)} aria-label="Shto">+</button>
              </div>
              <div className="line">{lek(i.price * i.quantity)}</div>
            </div>
          ))}
          <div className="cart-total"><span>Nëntotali</span><strong>{lek(subtotal)}</strong></div>
          {form.deliveryMethod === 'DELIVERY' && (
            <p className="muted small">+ transporti: çmimi caktohet me ju pasi të na telefononi ose t'ju telefonojmë, sipas zonës dhe sasisë.</p>
          )}
        </div>
      </div>

      <form className="card form" onSubmit={submit}>
        <h2>Të dhënat e porosisë</h2>
        <label>Emri dhe mbiemri<input required value={form.customerName} onChange={set('customerName')} maxLength={120} /></label>
        <label>Telefoni<input required type="tel" value={form.phone} onChange={set('phone')} placeholder="+355 ..." maxLength={40} /></label>

        <label>Marrja
          <select value={form.deliveryMethod} onChange={set('deliveryMethod')}>
            <option value="PICKUP">Marr vetë në dyqan (Ballsh)</option>
            <option value="DELIVERY">Dërgesë</option>
          </select>
        </label>

        {form.deliveryMethod === 'DELIVERY' && (
          <>
            <label>Zona
              <select value={form.area} onChange={set('area')}>{AREAS.map((a) => <option key={a}>{a}</option>)}</select>
            </label>
            <label>Adresa<input required value={form.address} onChange={set('address')} maxLength={300} /></label>
          </>
        )}

        <label>Data e dëshiruar (opsionale)
          <input type="date" min={today} value={form.wantedDate} onChange={set('wantedDate')} />
        </label>

        <label>Pagesa
          <select value={form.paymentMethod} onChange={set('paymentMethod')}>
            <option value="CASH">Para në dorë</option>
            <option value="WESTERN_UNION">Western Union</option>
          </select>
        </label>

        <label>Shënime (p.sh. shkrimi mbi tortë)
          <textarea rows={3} value={form.note} onChange={set('note')} maxLength={2000} />
        </label>

        {error && <p className="error">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Duke dërguar…' : 'Dërgo porosinë'}</button>
      </form>
    </div>
  );
}
