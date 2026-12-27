import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import ProductCard from '../components/ProductCard.jsx';

const IconCake = () => (<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c.9 1 1.3 1.8 1.3 2.5a1.3 1.3 0 0 1-2.6 0C10.7 4.8 11.1 4 12 3Z" fill="currentColor"/><path d="M5 11h14a1 1 0 0 1 1 1v2.2c-1 .9-2 .9-3 0s-2-.9-3 0-2 .9-3 0-2-.9-3 0-2 .9-3 0V12a1 1 0 0 1 1-1Zm-1 5.6c1 .8 2 .8 3 0s2-.8 3 0 2 .8 3 0 2-.8 3 0 2 .8 3 0V19a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2.4Z" fill="currentColor"/></svg>);
const IconStar = () => (<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.8 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.6l-5.4 3 1.1-6.1L3.2 9.2l6.1-.8L12 2.8Z" fill="currentColor"/></svg>);
const IconTruck = () => (<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v2h3.4a1 1 0 0 1 .8.4l2.6 3.5c.1.2.2.4.2.6V16a1 1 0 0 1-1 1h-1.1a2.9 2.9 0 0 1-5.8 0H9.9a2.9 2.9 0 0 1-5.8 0H4a1 1 0 0 1-1-1V6Zm11 4v3h5.1l-2.2-3H14ZM7 15.2a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Zm10 0a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z" fill="currentColor"/></svg>);
const IconArrow = () => (<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13m-5-5 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/></svg>);

// Hapur / mbyllur sipas orës në Shqipëri (çdo ditë 06:30 - 21:30)
function openNow() {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Tirane', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
    const h = Number(parts.find(x => x.type === 'hour').value) % 24;
    const m = Number(parts.find(x => x.type === 'minute').value);
    const t = h * 60 + m;
    return t >= 6 * 60 + 30 && t < 21 * 60 + 30;
  } catch { return null; }
}

export default function Home() {
  const [featured, setFeatured] = useState([]);
  const [open] = useState(openNow);
  const stack = useRef(null);

  // foto 3D: grupi i fotove anon drejt miut (vetëm me mi, jo në telefon, jo me "reduce motion")
  function tiltMove(e) {
    if (e.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = stack.current; const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--ry', `${(x * 16).toFixed(2)}deg`);
    el.style.setProperty('--rx', `${(-y * 12).toFixed(2)}deg`);
  }
  function tiltLeave() { const el = stack.current; el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); }
  // nëse skedari ka emër me shkronjë tjetër (Torte.png / torte.png), provo tjetrin
  function photoFallback(e) {
    const img = e.currentTarget;
    if (img.dataset.retry) return;
    img.dataset.retry = '1';
    img.src = img.getAttribute('src').includes('Torte') ? '/images/torte.png' : '/images/Torte.png';
  }
  useEffect(() => { api('/products?featured=true', { auth: false }).then(setFeatured).catch(() => {}); }, []);

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
         <div className="hero-inner">
          <p className="eyebrow">Ballsh · Mallakastër</p>
          <h1>Çdo moment i ëmbël<br />fillon te <em>Troka</em></h1>
          <p className="lead">Embëlsira të freskëta çdo ditë dhe torta të bëra sipas dëshirës suaj, për ditëlindje, dasma dhe çdo festë.</p>
          <div className="hero-cta">
            <Link to="/menuja" className="btn btn-hero">Shiko menunë <span className="btn-arrow"><IconArrow /></span></Link>
            <Link to="/menuja" className="btn ghost btn-hero">Porosit një tortë</Link>
          </div>
          <div className="hero-facts">
            <div className="fact"><span className="fact-icon"><IconCake /></span><span>Të freskëta<br />çdo ditë</span></div>
            <div className="fact"><span className="fact-icon"><IconStar /></span><span>Torta me<br />porosi</span></div>
            <div className="fact"><span className="fact-icon"><IconTruck /></span><span>Dërgesë dhe<br />marrje</span></div>
          </div>
          <p className="hero-hours">
            {open !== null && <span className={'dot ' + (open ? 'on' : 'off')} aria-hidden="true" />}
            {open === null ? 'Çdo ditë 06:30 - 21:30' : open ? 'Hapur tani · deri në 21:30' : 'Mbyllur tani · hapemi çdo ditë 06:30'}
          </p>
         </div>
         <div className="hero-photo" onPointerMove={tiltMove} onPointerLeave={tiltLeave}>
          <div className="photo-stack" ref={stack}>
           <div className="photo-main"><img src="/images/Torte.png" onError={photoFallback} alt="Tortë me glazurë çokollate nga Pasticeri Troka" /></div>
           <div className="photo-round"><img src="/images/torte-ditelindjeje.png" alt="Tortë ditëlindjeje me porosi" /></div>
           <div className="photo-badge">Torta me porosi<small>për çdo festë</small></div>
          </div>
         </div>
        </div>
      </section>

      <section className="section container">
        <h2>Të preferuarat</h2>
        {featured.length === 0
          ? <p className="muted">Menuja po përditësohet. <Link to="/menuja">Shihni të gjithë produktet</Link>.</p>
          : <div className="grid">{featured.map((p) => <ProductCard key={p.id} product={p} />)}</div>}
        <p className="center"><Link to="/menuja" className="btn ghost">Të gjitha produktet →</Link></p>
      </section>

      <section className="section alt">
        <div className="container steps">
          <div><span className="step-n">1</span><h3>Zgjidhni</h3><p>Shfletoni menunë dhe shtoni në shportë ç'ju pëlqen.</p></div>
          <div><span className="step-n">2</span><h3>Porosisni</h3><p>Plotësoni të dhënat: marrje në dyqan ose dërgesë.</p></div>
          <div><span className="step-n">3</span><h3>Bien dakord</h3><p>Ju kontaktojmë dhe konfirmojmë çmimin e transportit sipas zonës dhe sasisë.</p></div>
        </div>
      </section>

      <section className="section container two-col">
        <div>
          <h2>Dërgesa në Mallakastër, Fier dhe më gjerë</h2>
          <p>Dërgojmë në Ballsh, në gjithë Mallakastrën, në Fier dhe në zona të tjera. Çmimi i transportit varet nga vendndodhja dhe sasia, ndaj çdo porosie i telefonojmë klientit dhe biem dakord bashkë.</p>
          <p className="muted">Pagesa: para në dorë ,bankë ose Western Union.</p>
        </div>
        <div className="card info">
          <h3>Vizitoni dyqanin</h3>
          <p> Rruga Ramiz Aranitasi, Ballsh</p>
          <p> Çdo ditë 06:30-21:30</p>
          <p> +355 69 250 4646</p>
          <p><a className="btn small" href="https://wa.me/355692504646" target="_blank" rel="noreferrer">Na shkruani në WhatsApp</a></p>
        </div>
      </section>
    </>
  );
}
