import { useCallback, useEffect, useState } from 'react';
import { api, lek } from '../api.js';
import { useAuth } from '../context.jsx';
import { STATUS_SQ } from './MyOrders.jsx';
import AdminOverview from './AdminOverview.jsx';

const PAY_SQ = { UNPAID: 'Pa paguar', DEPOSIT_PAID: 'Parapagim', PAID: 'Paguar' };
const METHOD_SQ = { CASH: 'Para në dorë', WESTERN_UNION: 'Western Union', BANK_TRANSFER: 'Transfertë bankare' };
const TYPE_SQ = { DESSERT: 'Embëlsirë', CAKE: 'Tortë', COOKIE: 'Biskotë', DRINK: 'Pije', OTHER: 'Tjetër' };

export default function Admin() {
  const { isStaff, isAdmin } = useAuth();
  const [tab, setTab] = useState(isAdmin ? 'overview' : 'orders');

  if (!isStaff) {
    return <div className="container section"><h1>Nuk keni të drejtë të hyni këtu.</h1></div>;
  }

  return (
    <div className="container section">
      <h1>Paneli i administrimit</h1>
      {isAdmin && tab !== 'overview' && <Stats />}
      <div className="chips">
        {isAdmin && <button className={tab === 'overview' ? 'chip on' : 'chip'} onClick={() => setTab('overview')}>Pasqyra</button>}
        <button className={tab === 'orders' ? 'chip on' : 'chip'} onClick={() => setTab('orders')}>Porositë</button>
        <button className={tab === 'products' ? 'chip on' : 'chip'} onClick={() => setTab('products')}>Produktet</button>
        {isAdmin && <button className={tab === 'invoices' ? 'chip on' : 'chip'} onClick={() => setTab('invoices')}>Faturat</button>}
        {isAdmin && <button className={tab === 'customers' ? 'chip on' : 'chip'} onClick={() => setTab('customers')}>Klientët</button>}
      </div>
      {tab === 'overview' && isAdmin && <AdminOverview />}
      {tab === 'orders' && <Orders />}
      {tab === 'products' && <Products />}
      {tab === 'invoices' && isAdmin && <Invoices />}
      {tab === 'customers' && isAdmin && <Customers />}
    </div>
  );
}

function Stats() {
  const [s, setS] = useState(null);
  useEffect(() => { api('/admin/stats').then(setS).catch(() => {}); }, []);
  if (!s) return null;
  return (
    <div className="stats">
      <div className="card"><span>Porosi sot</span><strong>{s.ordersToday}</strong></div>
      <div className="card"><span>Të reja</span><strong>{s.newOrders}</strong></div>
      <div className="card"><span>Shitje sot</span><strong>{lek(s.revenueToday)}</strong></div>
      <div className="card"><span>Klientë</span><strong>{s.customers}</strong></div>
    </div>
  );
}

function Orders() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');
  const [openInvoice, setOpenInvoice] = useState(null);

  const load = useCallback(() => {
    api('/admin/orders').then(setOrders).catch((e) => setError(e.message));
  }, []);
  useEffect(() => {
    load();
    const t = setInterval(load, 30000); // refresh every 30s to catch new orders
    return () => clearInterval(t);
  }, [load]);

  async function patch(id, body) {
    setError('');
    try {
      const updated = await api(`/admin/orders/${id}`, { method: 'PATCH', body });
      setOrders((cur) => cur.map((o) => (o.id === id ? updated : o)));
    } catch (e) { setError(e.message); }
  }

  async function makeInvoice(id) {
    setError('');
    try {
      const inv = await api(`/admin/orders/${id}/invoice`, { method: 'POST' });
      setOrders((cur) => cur.map((o) => (o.id === id ? { ...o, invoiceId: inv.id } : o)));
      setOpenInvoice(inv.id);
    } catch (e) { setError(e.message); }
  }

  if (openInvoice) return <InvoiceView id={openInvoice} onClose={() => setOpenInvoice(null)} />;

  return (
    <div>
      {error && <p className="error">{error}</p>}
      {!orders && <p className="muted">Duke ngarkuar…</p>}
      {orders?.length === 0 && <p className="muted">Nuk ka porosi ende.</p>}
      {orders?.map((o) => <OrderCard key={o.id} o={o} onPatch={patch} onInvoice={makeInvoice} onOpenInvoice={setOpenInvoice} />)}
    </div>
  );
}

function OrderCard({ o, onPatch, onInvoice, onOpenInvoice }) {
  const [fee, setFee] = useState(o.deliveryFee ?? '');
  const locked = o.invoiceId != null;

  return (
    <div className="card order">
      <div className="order-head">
        <strong>#{o.id} · {o.customerName}</strong>
        <span className={`status ${o.status}`}>{STATUS_SQ[o.status]}</span>
      </div>
      <p>
        📞 <a href={`tel:${o.phone}`}>{o.phone}</a> · {new Date(o.createdAt).toLocaleString('sq-AL')}
        {o.wantedDate && <> · <strong>Për: {o.wantedDate}</strong></>}
      </p>
      <p>
        {o.deliveryMethod === 'DELIVERY' ? `🚚 Dërgesë: ${o.area}, ${o.address}` : '🏪 Marrje në dyqan'}
        {' · '}{METHOD_SQ[o.paymentMethod]}
      </p>
      <ul>{o.items.map((i) => <li key={i.id}>{i.quantity}{i.unit ? ` ${i.unit} ` : ' × '}{i.productName} ({lek(i.lineTotal)})</li>)}</ul>
      {o.note && <p className="note">📝 {o.note}</p>}
      <p>Nëntotali: {lek(o.subtotal)} · <strong>Totali: {lek(o.total)}</strong>
        {o.deliveryMethod === 'DELIVERY' && o.deliveryFee == null && <span className="warn"> (transporti pa caktuar)</span>}</p>

      <div className="order-actions">
        <label>Statusi
          <select value={o.status} onChange={(e) => onPatch(o.id, { status: e.target.value })}>
            {Object.entries(STATUS_SQ).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label>Pagesa
          <select value={o.paymentStatus} onChange={(e) => onPatch(o.id, { paymentStatus: e.target.value })}>
            {Object.entries(PAY_SQ).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        {o.deliveryMethod === 'DELIVERY' && (
          <label>Transporti (Lekë)
            <span className="inline">
              <input type="number" min="0" value={fee} disabled={locked} onChange={(e) => setFee(e.target.value)} />
              <button className="btn small" disabled={fee === '' || locked} onClick={() => onPatch(o.id, { deliveryFee: Number(fee) })}>Ruaj</button>
            </span>
          </label>
        )}
        <label>Faturë
          <span className="inline">
            {locked
              ? <button className="btn small" onClick={() => onOpenInvoice(o.invoiceId)}>Shiko faturën</button>
              : <button className="btn small" onClick={() => onInvoice(o.id)}>Krijo faturën</button>}
          </span>
        </label>
      </div>
    </div>
  );
}

const FISCAL_SQ = { NOT_SUBMITTED: 'Nuk është dërguar në Tatime', ACCEPTED: 'Fiskalizuar' };

function InvoiceView({ id, onClose }) {
  const [inv, setInv] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api(`/admin/invoices/${id}`).then(setInv).catch((e) => setError(e.message)); }, [id]);

  if (error) return <div><p className="error">{error}</p><button className="btn ghost" onClick={onClose}>← Mbrapa</button></div>;
  if (!inv) return <p className="muted">Duke ngarkuar…</p>;

  return (
    <div>
      <div className="inline no-print" style={{ marginBottom: 12 }}>
        <button className="btn ghost" onClick={onClose}>← Mbrapa</button>
        <button className="btn" onClick={() => window.print()}>Printo</button>
      </div>
      <div className="card invoice-sheet">
        <div className="order-head">
          <h2>Faturë nr. {inv.number}</h2>
          <span className="muted">{new Date(inv.issuedAt).toLocaleDateString('sq-AL')}</span>
        </div>
        <div className="form-grid">
          <div>
            <strong>Shitësi</strong>
            <p>{inv.sellerName}<br />NUIS: {inv.sellerNuis}<br />{inv.sellerAddress}</p>
          </div>
          <div>
            <strong>Blerësi</strong>
            <p>{inv.buyerName}<br />{inv.buyerPhone}{inv.buyerAddress && <><br />{inv.buyerAddress}</>}</p>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Përshkrimi</th><th>Sasia</th><th>Çmimi</th><th>Vlera</th></tr></thead>
            <tbody>
              {inv.lines.map((l) => (
                <tr key={l.id}><td>{l.description}</td><td>{l.quantity}</td><td>{lek(l.unitPrice)}</td><td>{lek(l.lineTotal)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="totals">
          Vlera pa TVSH: {lek(inv.totalNet)}<br />
          TVSH {Number(inv.vatRate)}%: {lek(inv.vatAmount)}<br />
          <strong>Totali: {lek(inv.totalGross)}</strong>
        </p>
        <p className="muted small">Pagesa: {METHOD_SQ[inv.paymentMethod]}</p>
        <p className="muted small">Statusi fiskal: {FISCAL_SQ[inv.fiscalStatus] || inv.fiscalStatus}{inv.fiscalNivf && <> · NIVF: {inv.fiscalNivf}</>}</p>
        {inv.fiscalStatus !== 'ACCEPTED' && (
          <p className="note small">Kjo është fatura e brendshme e programit. Nuk ka NIVF dhe QR nga Drejtoria e Tatimeve, ndaj nuk është ende faturë fiskale.</p>
        )}
      </div>
    </div>
  );
}

function Invoices() {
  const [list, setList] = useState(null);
  const [open, setOpen] = useState(null);
  useEffect(() => { api('/admin/invoices').then(setList).catch(() => setList([])); }, []);

  if (open) return <InvoiceView id={open} onClose={() => setOpen(null)} />;
  return (
    <div className="card table-wrap">
      <table>
        <thead><tr><th>Nr.</th><th>Data</th><th>Klienti</th><th>Totali</th><th></th></tr></thead>
        <tbody>
          {list?.map((i) => (
            <tr key={i.id}>
              <td>{i.number}</td>
              <td>{new Date(i.issuedAt).toLocaleDateString('sq-AL')}</td>
              <td>{i.buyerName}</td>
              <td>{lek(i.totalGross)}</td>
              <td><button className="btn small ghost" onClick={() => setOpen(i.id)}>Shiko</button></td>
            </tr>
          ))}
          {list?.length === 0 && <tr><td colSpan="5" className="muted">Nuk ka fatura ende. Krijojini nga një porosi.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

const EMPTY = { name: '', description: '', price: '', unit: '', imageUrl: '', type: 'DESSERT', categoryId: '', featured: false, available: true, leadTimeHours: 0 };

function Products() {
  const [products, setProducts] = useState(null);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    Promise.all([api('/admin/products'), api('/categories', { auth: false })])
      .then(([p, c]) => { setProducts(p); setCategories(c); })
      .catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  function edit(p) {
    setEditing(p.id);
    setForm({
      name: p.name, description: p.description || '', price: p.price, unit: p.unit || '', imageUrl: p.imageUrl || '', type: p.type,
      categoryId: p.category?.id ?? '', featured: p.featured, available: p.available, leadTimeHours: p.leadTimeHours,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function save(e) {
    e.preventDefault();
    setError('');
    const body = {
      ...form,
      price: Number(form.price),
      leadTimeHours: Number(form.leadTimeHours) || 0,
      categoryId: form.categoryId === '' ? null : Number(form.categoryId),
    };
    try {
      if (editing) await api(`/admin/products/${editing}`, { method: 'PUT', body });
      else await api('/admin/products', { method: 'POST', body });
      setForm(EMPTY);
      setEditing(null);
      load();
    } catch (err) { setError(err.message); }
  }

  async function toggle(p) {
    try {
      await api(`/admin/products/${p.id}`, {
        method: 'PUT',
        body: {
          name: p.name, description: p.description, price: p.price, unit: p.unit, imageUrl: p.imageUrl, type: p.type,
          categoryId: p.category?.id ?? null, available: !p.available, featured: p.featured, leadTimeHours: p.leadTimeHours,
        },
      });
      load();
    } catch (err) { setError(err.message); }
  }

  return (
    <div>
      <form className="card form" onSubmit={save}>
        <h2>{editing ? 'Ndrysho produktin' : 'Shto produkt'}</h2>
        <div className="form-grid">
          <label>Emri<input required value={form.name} onChange={set('name')} /></label>
          <label>Çmimi (Lekë)<input required type="number" min="0" step="1" value={form.price} onChange={set('price')} /></label>
          <label>Njësia (shkruani vetë)
            <input list="units" value={form.unit} onChange={set('unit')} maxLength={30} placeholder="p.sh. copë, kg, gram, tavë" />
            <datalist id="units">{['copë', 'kg', 'gram', 'tavë', 'porcion', 'kuti', 'litër'].map((u) => <option key={u} value={u} />)}</datalist>
          </label>
          <label>Lloji
            <select value={form.type} onChange={set('type')}>{Object.entries(TYPE_SQ).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          </label>
          <label>Kategoria
            <select value={form.categoryId} onChange={set('categoryId')}>
              <option value="">(pa kategori)</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label>Foto (URL)<input value={form.imageUrl} onChange={set('imageUrl')} placeholder="https://…" /></label>
          <label>Porosi përpara (orë, 0 = gati)<input type="number" min="0" value={form.leadTimeHours} onChange={set('leadTimeHours')} /></label>
        </div>
        <label>Përshkrimi<textarea rows={2} value={form.description} onChange={set('description')} /></label>
        <div className="checks">
          <label><input type="checkbox" checked={form.featured} onChange={set('featured')} /> Të preferuarat (faqja kryesore)</label>
          <label><input type="checkbox" checked={form.available} onChange={set('available')} /> I disponueshëm</label>
        </div>
        {error && <p className="error">{error}</p>}
        <div>
          <button className="btn">{editing ? 'Ruaj ndryshimet' : 'Shto'}</button>
          {editing && <button type="button" className="btn ghost" onClick={() => { setEditing(null); setForm(EMPTY); }}>Anulo</button>}
        </div>
      </form>

      <div className="card table-wrap">
        <table>
          <thead><tr><th>Emri</th><th>Çmimi</th><th>Lloji</th><th>Statusi</th><th></th></tr></thead>
          <tbody>
            {products?.map((p) => (
              <tr key={p.id} className={p.available ? '' : 'off'}>
                <td>{p.name}</td>
                <td>{lek(p.price)}{p.unit ? ` / ${p.unit}` : ''}</td>
                <td>{TYPE_SQ[p.type]}</td>
                <td>{p.available ? 'Aktiv' : 'I fshehur'}</td>
                <td className="row-actions">
                  <button className="btn small ghost" onClick={() => edit(p)}>Ndrysho</button>
                  <button className="btn small ghost" onClick={() => toggle(p)}>{p.available ? 'Fshih' : 'Shfaq'}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Customers() {
  const [list, setList] = useState(null);
  useEffect(() => { api('/admin/customers').then(setList).catch(() => setList([])); }, []);
  return (
    <div className="card table-wrap">
      <table>
        <thead><tr><th>Emri</th><th>Email</th><th>Telefoni</th><th>Regjistruar</th></tr></thead>
        <tbody>
          {list?.map((c) => (
            <tr key={c.id}><td>{c.fullName}</td><td>{c.email}</td><td>{c.phone}</td><td>{new Date(c.createdAt).toLocaleDateString('sq-AL')}</td></tr>
          ))}
          {list?.length === 0 && <tr><td colSpan="4" className="muted">Nuk ka klientë të regjistruar ende.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
