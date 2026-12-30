import { useEffect, useMemo, useRef, useState } from 'react';
import { api, lek } from '../api.js';
import { STATUS_SQ } from './MyOrders.jsx';

// Pasqyra e shitjeve: tregues, grafikë dhe kopje rezervë (CSV). Vetëm për administratorin.

const RANGES = [7, 30, 90];
const DAYS_SQ = ['e diel', 'e hënë', 'e martë', 'e mërkurë', 'e enjte', 'e premte', 'e shtunë'];
const MONTHS_SQ = ['janar', 'shkurt', 'mars', 'prill', 'maj', 'qershor', 'korrik', 'gusht', 'shtator', 'tetor', 'nëntor', 'dhjetor'];

function shortDate(iso) { const [, m, d] = iso.split('-'); return `${d}.${m}`; }
function longDate(iso) {
  const d = new Date(`${iso}T12:00:00`);
  return `${DAYS_SQ[d.getDay()]}, ${d.getDate()} ${MONTHS_SQ[d.getMonth()]}`;
}

// A "nice" top for the axis with a tick step that is also nice (1, 2, 2.5, 5 x 10^n)
function niceScale(v) {
  if (v <= 0) return { max: 4, ticks: 4 };
  const p = 10 ** Math.floor(Math.log10(v));
  const f = v / p;
  const n = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  const ticks = n === 2.5 || n === 5 || n === 10 ? 5 : 4;
  return { max: n * p, ticks };
}
function fmtAxis(v) {
  if (v >= 1000) { const k = v / 1000; return `${Number.isInteger(k) ? k : k.toFixed(1).replace(/\.0$/, '')}k`; }
  return `${Math.round(v)}`;
}

// The chart is drawn at its real pixel width, so text keeps the same size on a phone and on a computer.
function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(560);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const set = (x) => setW(Math.max(260, Math.floor(x)));
    set(el.clientWidth || 560);
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([e]) => set(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

const H = 240, ML = 44, MR = 8, MT = 10, MB = 28;

function Axis({ W, max, ticks }) {
  return Array.from({ length: ticks + 1 }, (_, i) => {
    const y = H - MB - ((H - MT - MB) * i) / ticks;
    return (
      <g key={i}>
        <line x1={ML} x2={W - MR} y1={y} y2={y} className="ch-grid" />
        <text x={ML - 8} y={y + 4} textAnchor="end" className="ch-axis">{fmtAxis((max / ticks) * i)}</text>
      </g>
    );
  });
}

// every Nth label, counted back from the last day, so the last date is always shown and none overlap
function XLabels({ W, data }) {
  const per = (W - ML - MR) / data.length;
  const fit = Math.max(2, Math.floor((W - ML - MR) / 64));
  const step = Math.ceil(data.length / fit);
  return data.map((d, i) => (data.length - 1 - i) % step === 0 && (
    <text key={d.date} x={ML + per * i + per / 2} y={H - 8} textAnchor="middle" className="ch-axis">{shortDate(d.date)}</text>
  ));
}

function Tip({ W, i, data, children }) {
  if (i == null) return null;
  const x = ML + ((W - ML - MR) / data.length) * (i + 0.5);
  return (
    <div className="ch-tip" style={{ left: Math.min(Math.max(x, 70), W - 70) }}>
      <strong>{longDate(data[i].date)}</strong>
      {children(data[i])}
    </div>
  );
}

function SalesChart({ data }) {
  const [wrap, W] = useWidth();
  const [hover, setHover] = useState(null);
  const { max, ticks } = niceScale(Math.max(...data.map((d) => Number(d.revenue))));
  const per = (W - ML - MR) / data.length;
  const gap = per > 8 ? 3 : per > 4 ? 1.5 : 0.6;
  const ph = H - MT - MB;
  return (
    <div className="ch-wrap" ref={wrap} onMouseLeave={() => setHover(null)}>
      <svg width={W} height={H} role="img" aria-label="Shitjet për çdo ditë">
        <Axis W={W} max={max} ticks={ticks} />
        {data.map((d, i) => {
          const h = (Number(d.revenue) / max) * ph;
          return (
            <g key={d.date}>
              {h > 0 && <rect x={ML + per * i + gap / 2} y={H - MB - h} width={Math.max(per - gap, 1)} height={h} rx="2" className={'ch-bar' + (hover === i ? ' on' : '')} />}
              <rect x={ML + per * i} y={MT} width={per} height={ph} fill="transparent"
                onMouseEnter={() => setHover(i)} onTouchStart={() => setHover(i)} />
            </g>
          );
        })}
        <XLabels W={W} data={data} />
      </svg>
      <Tip W={W} i={hover} data={data}>{(d) => <span>{lek(d.revenue)} · {d.orders} porosi</span>}</Tip>
    </div>
  );
}

function CustomersChart({ data }) {
  const [wrap, W] = useWidth();
  const [hover, setHover] = useState(null);
  const { max, ticks } = niceScale(Math.max(...data.map((d) => d.customers), 4));
  const per = (W - ML - MR) / data.length;
  const ph = H - MT - MB;
  const pts = data.map((d, i) => [ML + per * i + per / 2, H - MB - (d.customers / max) * ph]);
  const line = pts.map((p) => p.join(',')).join(' ');
  const area = `${pts[0][0]},${H - MB} ${line} ${pts[pts.length - 1][0]},${H - MB}`;
  const cur = pts[hover ?? pts.length - 1];
  return (
    <div className="ch-wrap" ref={wrap} onMouseLeave={() => setHover(null)}>
      <svg width={W} height={H} role="img" aria-label="Klientët e regjistruar gjithsej">
        <Axis W={W} max={max} ticks={ticks} />
        <polygon points={area} className="ch-area" />
        <polyline points={line} className="ch-line" />
        {hover != null && <line x1={cur[0]} x2={cur[0]} y1={MT} y2={H - MB} className="ch-cross" />}
        <circle cx={cur[0]} cy={cur[1]} r="4.5" className="ch-dot" />
        {data.map((d, i) => (
          <rect key={d.date} x={ML + per * i} y={MT} width={per} height={ph} fill="transparent"
            onMouseEnter={() => setHover(i)} onTouchStart={() => setHover(i)} />
        ))}
        <XLabels W={W} data={data} />
      </svg>
      <Tip W={W} i={hover} data={data}>{(d) => <span>{d.customers} klientë gjithsej</span>}</Tip>
    </div>
  );
}

function HBars({ rows, format, empty }) {
  if (!rows.length) return <p className="muted">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="hbars">
      {rows.map((r) => (
        <li key={r.label}>
          <span className="hb-label">{r.label}</span>
          <span className="hb-track"><span className="hb-fill" style={{ width: `${Math.max((r.value / max) * 100, 2)}%` }} /></span>
          <span className="hb-value">{format(r.value)}{r.note && <small> · {r.note}</small>}</span>
        </li>
      ))}
    </ul>
  );
}

// ---- backup: download orders / customers as CSV (opens in Excel) ----
function csvCell(v) {
  const s = v == null ? '' : String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
function downloadCsv(name, header, rows) {
  const text = '\ufeff' + [header, ...rows].map((r) => r.map(csvCell).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Backup() {
  const [busy, setBusy] = useState('');
  const day = new Date().toISOString().slice(0, 10);
  async function orders() {
    setBusy('orders');
    try {
      const list = await api('/admin/orders');
      downloadCsv(`porosite-${day}.csv`,
        ['Nr', 'Data', 'Klienti', 'Telefoni', 'Adresa', 'Zona', 'Marrja', 'Statusi', 'Pagesa', 'Nentotali', 'Dergesa', 'Totali', 'Produktet', 'Shenim'],
        list.map((o) => [o.id, o.createdAt, o.customerName, o.phone, o.address, o.area, o.deliveryMethod, STATUS_SQ[o.status] || o.status,
          o.paymentStatus, o.subtotal, o.deliveryFee, o.total ?? '', o.items.map((i) => `${i.quantity}${i.unit ? ' ' + i.unit : 'x'} ${i.productName}`).join(' + '), o.note]));
    } finally { setBusy(''); }
  }
  async function customers() {
    setBusy('customers');
    try {
      const list = await api('/admin/customers');
      downloadCsv(`klientet-${day}.csv`, ['Nr', 'Emri', 'Email', 'Telefoni', 'Regjistruar'],
        list.map((c) => [c.id, c.fullName, c.email, c.phone, c.createdAt]));
    } finally { setBusy(''); }
  }
  return (
    <section className="card backup chart-card">
      <div>
        <h3>Kopje rezervë</h3>
        <p className="muted">Shkarkoni porositë dhe klientët në një skedar që hapet në Excel. Bëjeni kështu një herë në javë, sidomos nëse faqja ndodhet në një host falas.</p>
      </div>
      <div className="backup-btns">
        <button className="btn small" onClick={orders} disabled={!!busy}>{busy === 'orders' ? 'Po shkarkohet…' : 'Shkarko porositë'}</button>
        <button className="btn small" onClick={customers} disabled={!!busy}>{busy === 'customers' ? 'Po shkarkohet…' : 'Shkarko klientët'}</button>
      </div>
    </section>
  );
}

export default function AdminOverview() {
  const [days, setDays] = useState(30);
  const [a, setA] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    api(`/admin/analytics?days=${days}`).then(setA).catch((e) => setError(e.message));
  }, [days]);

  const noSales = useMemo(() => a && a.daily.every((d) => Number(d.revenue) === 0), [a]);

  if (error) return <p className="error">{error}</p>;
  if (!a) return <p className="muted">Po ngarkohen statistikat…</p>;

  return (
    <div className="overview">
      <div className="kpis">
        <div className="card"><span>Shitje gjithsej</span><strong>{lek(a.totalRevenue)}</strong><small>pa porositë e anuluara</small></div>
        <div className="card"><span>Shitje, {a.days} ditët e fundit</span><strong>{lek(a.revenueInRange)}</strong><small>{a.ordersInRange} porosi</small></div>
        <div className="card"><span>Porosi gjithsej</span><strong>{a.totalOrders}</strong><small>mesatarja {lek(a.averageOrder)}</small></div>
        <div className="card"><span>Klientë të regjistruar</span><strong>{a.totalCustomers}</strong><small>gjithsej</small></div>
      </div>

      <div className="chips">
        {RANGES.map((r) => (
          <button key={r} className={days === r ? 'chip on' : 'chip'} onClick={() => setDays(r)}>{r} ditë</button>
        ))}
      </div>

      <div className="chart-grid">
        <section className="card chart-card wide">
          <h3>Shitjet për çdo ditë (Lekë)</h3>
          {noSales ? <p className="muted">Nuk ka shitje në këtë periudhë.</p> : <SalesChart data={a.daily} />}
        </section>

        <section className="card chart-card">
          <h3>Klientët e regjistruar</h3>
          <CustomersChart data={a.daily} />
        </section>

        <section className="card chart-card">
          <h3>Produktet më të shitura</h3>
          <HBars
            rows={a.topProducts.map((p) => ({ label: p.name, value: Number(p.revenue), note: `${p.timesOrdered}×` }))}
            format={lek}
            empty="Ende nuk ka porosi."
          />
        </section>

        <section className="card chart-card">
          <h3>Porositë sipas statusit</h3>
          <HBars
            rows={a.statuses.map((s) => ({ label: STATUS_SQ[s.status] || s.status, value: s.count }))}
            format={(v) => `${v}`}
            empty="Ende nuk ka porosi."
          />
        </section>

        <Backup />
      </div>

      <details className="card table-details">
        <summary>Shiko shitjet si tabelë</summary>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Data</th><th>Porosi</th><th>Shitje</th><th>Klientë gjithsej</th></tr></thead>
            <tbody>
              {[...a.daily].reverse().map((d) => (
                <tr key={d.date}><td>{longDate(d.date)}</td><td>{d.orders}</td><td>{lek(d.revenue)}</td><td>{d.customers}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

    </div>
  );
}
