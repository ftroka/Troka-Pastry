import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import ProductCard from '../components/ProductCard.jsx';

export default function Home() {
  const [featured, setFeatured] = useState([]);
  useEffect(() => { api('/products?featured=true', { auth: false }).then(setFeatured).catch(() => {}); }, []);

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <p className="eyebrow">Ballsh · Mallakastër</p>
          <h1>Çdo moment i ëmbël<br />fillon te <em>Troka</em></h1>
          <p className="lead">Embëlsira të freskëta çdo ditë dhe torta të bëra sipas dëshirës suaj, për ditëlindje, dasma dhe çdo festë.</p>
          <div className="hero-cta">
            <Link to="/menuja" className="btn">Shiko menunë</Link>
            <Link to="/menuja" className="btn ghost">Porosit një tortë</Link>
          </div>
          <p className="hero-hours"> Çdo ditë 06:30 - 21:30</p>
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
