import { useEffect, useState } from 'react';
import { api } from '../api.js';

const FALLBACK = {
  name: 'Pasticeri Troka',
  address: 'Rruga Ramiz Aranitasi, Ballsh',
  phoneMobile: '+355692504646',
  phoneFixed: '+031323486',
  hours: 'Çdo ditë 06:30 - 21:30',
};

// Edit these texts to tell your own story (since when, who makes the sweets, etc.)
const ABOUT = [
  'Pasticeri Troka është dyqani juaj i ëmbëlsirave në Ballsh. Çdo ditë, nga ora 06:30 deri në 21:30, ju presim me embëlsira të freskëta dhe me specialitetet tradicionale që e bëjnë tryezën më të ëmbël: trileçe, bakllava, revani, zupa dhe tiramisu.',
  'Për ditëlindje dhe festa i bëjmë tortat sipas dëshirës suaj. Na tregoni çfarë keni në mendje dhe e bëjmë bashkë. Dërgojmë në Ballsh, në gjithë Mallakastrën, në Fier dhe në zona të tjera, ose mund t\'i merrni vetë në dyqan.',
];
const POINTS = [
  ['🍰', 'Të freskëta çdo ditë', 'Embëlsira që përgatiten vazhdimisht gjatë ditës.'],
  ['🎂', 'Torta me porosi', 'Sipas madhësisë dhe dekorimit që dëshironi.'],
  ['🚚', 'Dërgesë dhe marrje', 'Ballsh, Mallakastër, Fier dhe më gjerë.'],
];

export default function Footer() {
  const [shop, setShop] = useState(FALLBACK);
  useEffect(() => { api('/shop', { auth: false }).then(setShop).catch(() => {}); }, []);

  const mapQuery = encodeURIComponent(`${shop.name}, ${shop.address}, Albania`);

  return (
    <footer className="footer">
      <section id="rreth-nesh" className="container about">
        <p className="eyebrow">Rreth nesh</p>
        <h2>Ëmbëlsia që e njihni, çdo ditë në Ballsh</h2>
        <div className="about-grid">
          <div>
            {ABOUT.map((t) => <p key={t}>{t}</p>)}
          </div>
          <ul className="about-points">
            {POINTS.map(([icon, title, text]) => (
              <li key={title}><span aria-hidden="true">{icon}</span><div><strong>{title}</strong><p>{text}</p></div></li>
            ))}
          </ul>
        </div>
      </section>

      <div className="container footer-grid">
        <div>
          <h4>Na gjeni</h4>
          <p>📍 {shop.address}</p>
          <p>🕕 Çdo ditë 06:30-21:30</p>
        </div>
        <div>
          <h4>Kontakt</h4>
          <p>📞 <a href={`tel:${shop.phoneMobile}`}>{shop.phoneMobile}</a></p>
          <p>☎️ <a href={`tel:${shop.phoneFixed}`}>{shop.phoneFixed}</a></p>
          <p>💬 <a href={`https://wa.me/${shop.phoneMobile.replace(/\D/g, '')}`} target="_blank" rel="noreferrer">WhatsApp</a></p>
        </div>
      </div>
      <div className="container map-block">
        <h4>Mund të na gjeni këtu</h4>
        <div className="map-wrap">
          <iframe
            title={`Harta: ${shop.name}`}
            src={`https://www.google.com/maps?q=${mapQuery}&output=embed`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>
        <p><a href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`} target="_blank" rel="noreferrer">📍 Hape në Google Maps</a></p>
      </div>
      <div className="container footer-bottom">© {new Date().getFullYear()} {shop.name}. Të gjitha të drejtat e rezervuara.</div>
    </footer>
  );
}
