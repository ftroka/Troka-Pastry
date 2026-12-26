import { useEffect, useState } from 'react';
import { api } from '../api.js';

const FALLBACK = {
  name: 'Pasticeri Troka',
  address: 'Rruga Ramiz Aranitasi, Ballsh',
  phoneMobile: '+355692504646',
  phoneFixed: '+031323486',
  hours: 'Çdo ditë 06:30 - 21:30',
};

export default function Footer() {
  const [shop, setShop] = useState(FALLBACK);
  useEffect(() => { api('/shop', { auth: false }).then(setShop).catch(() => {}); }, []);

  const mapQuery = encodeURIComponent(`${shop.name}, ${shop.address}, Albania`);

  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <h3>{shop.name}</h3>
          <p>Embëlsira të freskëta çdo ditë dhe torta me porosi, në zemër të Ballshit.</p>
        </div>
        <div>
          <h4>Na gjeni</h4>
          <p>📍 {shop.address}</p>
          <p>🕕 Çdo ditë 06:30-21:30 </p>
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
