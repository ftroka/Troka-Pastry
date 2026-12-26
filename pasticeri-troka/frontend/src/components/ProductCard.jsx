import { useCart } from '../context.jsx';
import { lek } from '../api.js';

const EMOJI = { CAKE: '🎂', DESSERT: '🍰', COOKIE: '🍪', DRINK: '🥤', OTHER: '🍯' };

// File names must match EXACTLY (capital letters too). Keys: lower case, no accents, no spaces at the ends.
const PRODUCT_IMAGES = {
  'trilece': '/images/Trilece.png',
  'bakllave': '/images/bakllava.png',
  'tiramisu': '/images/Tiramisu.png',
  'revani': '/images/Revani.png',
  'zupa': '/images/Zupa.png',
  'torte ditelindjeje': '/images/torte-ditelindjeje.png',
  'torte': '/images/Torte.png',
};

function normalizeName(name) {
  return name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

export default function ProductCard({ product }) {
  const { items, add, setQty } = useCart();
  const qty = items.find((i) => i.productId === product.id)?.quantity || 0;
  const image = product.imageUrl || PRODUCT_IMAGES[normalizeName(product.name)];
  const orderable = Number(product.price) > 0;

  return (
    <article className="card product">
      <div className="product-img">
        {image
          ? <img src={image} alt={product.name} loading="lazy" />
          : <span aria-hidden="true">{EMOJI[product.type] || '🍰'}</span>}
      </div>

      <div className="product-body">
        <h3>{product.name}</h3>
        {product.description && <p className="muted">{product.description}</p>}
        {product.leadTimeHours > 0 && (
          <p className="tag">Porosi {Math.round(product.leadTimeHours / 24) || 1} ditë përpara</p>
        )}
        <div className="product-foot">
          {orderable ? (
            <>
              <strong>{lek(product.price)}{product.unit && <span className="unit"> / {product.unit}</span>}</strong>
              {qty === 0 && <button className="btn small" onClick={() => add(product)}>Shto</button>}
              {qty > 0 && <span className="in-order">✓ Në porosi</span>}
            </>
          ) : (
            <>
              <strong>Sipas porosisë</strong>
              <a className="btn small" href="tel:+355692504646">Telefono</a>
            </>
          )}
        </div>

        {orderable && qty > 0 && (
          <div className="stepper" role="group" aria-label={`Sasia për ${product.name}`}>
            <button onClick={() => setQty(product.id, qty - 1)} aria-label="Pakëso">−</button>
            <input
              type="number" min="0" max="500" value={qty} aria-label="Sasia"
              onChange={(e) => setQty(product.id, Number(e.target.value) || 0)}
            />
            <button onClick={() => setQty(product.id, qty + 1)} aria-label="Shto edhe një">+</button>
            {product.unit && <span className="muted">{product.unit}</span>}
            <strong className="stepper-total">{lek(Number(product.price) * qty)}</strong>
          </div>
        )}
      </div>
    </article>
  );
}
