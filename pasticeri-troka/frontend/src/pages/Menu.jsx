import { useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import ProductCard from '../components/ProductCard.jsx';

export default function Menu() {
  const [products, setProducts] = useState(null);
  const [categories, setCategories] = useState([]);
  const [cat, setCat] = useState('all');
  const [q, setQ] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api('/products', { auth: false }), api('/categories', { auth: false })])
      .then(([p, c]) => { setProducts(p); setCategories(c); })
      .catch((e) => setError(e.message));
  }, []);

  const shown = useMemo(() => {
    if (!products) return [];
    const term = q.trim().toLowerCase();
    return products.filter((p) =>
      (cat === 'all' || p.category?.id === cat) &&
      (!term || p.name.toLowerCase().includes(term)));
  }, [products, cat, q]);

  return (
    <div className="container section">
      <h1>Menuja</h1>
      <div className="filters">
        <input type="search" placeholder="Kërko embëlsirë…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="chips">
          <button className={cat === 'all' ? 'chip on' : 'chip'} onClick={() => setCat('all')}>Të gjitha</button>
          {categories.map((c) => (
            <button key={c.id} className={cat === c.id ? 'chip on' : 'chip'} onClick={() => setCat(c.id)}>{c.name}</button>
          ))}
        </div>
      </div>

      {error && <p className="error">{error}</p>}
      {!products && !error && <p className="muted">Duke ngarkuar…</p>}
      {products && shown.length === 0 && <p className="muted">Nuk u gjet asnjë produkt.</p>}
      <div className="grid">{shown.map((p) => <ProductCard key={p.id} product={p} />)}</div>
    </div>
  );
}
