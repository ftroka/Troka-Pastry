import { useState } from 'react';
import { useCart } from '../context.jsx';
import { lek } from '../api.js';

const EMOJI = { CAKE: '🎂', DESSERT: '🍰', COOKIE: '🍪', DRINK: '🥤', OTHER: '🍯' };

export default function ProductCard({ product }) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);

  function onAdd() {
    add(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  }

  return (
    <article className="card product">
      
<div className="product-img">
  {product.imageUrl || PRODUCT_IMAGES[normalizeName(product.name)]
    ? (
        <img
          src={product.imageUrl || PRODUCT_IMAGES[normalizeName(product.name)]}
          alt={product.name}
          loading="lazy"
        />
      )
    : (
        <span aria-hidden="true">
          {EMOJI[product.type] || '🍰'}
        </span>
      )}
</div>

      <div className="product-body">
        <h3>{product.name}</h3>
        {product.description && <p className="muted">{product.description}</p>}
        {product.leadTimeHours > 0 && (
          <p className="tag">Porosi {Math.round(product.leadTimeHours / 24) || 1} ditë përpara</p>
        )}
        <div className="product-foot">
          {Number(product.price) > 0 ? (
            <>
              <strong>{lek(product.price)}</strong>
              <button className="btn small" onClick={onAdd}>{added ? '✓ U shtua' : 'Shto'}</button>
            </>
          ) : (
            <>
              <strong>Sipas porosisë</strong>
              <a className="btn small" href="tel:+355692504646">Telefono</a>
            </>
          )}
        </div>
      </div>
    </article>
  );
}

const PRODUCT_IMAGES = {
  'trilece': '/images/Trilece.png',
  'bakllave': '/images/bakllave.png',
  'tiramisu': '/images/Tiramisu.png',
  'revani': '/images/Revani.png',
  'zupa': '/images/Zupa.png',
  'torte ditelindjeje': '/images/torte-ditelindjeje.png',
  'torte': '/images/torte.png',
};

function normalizeName(name) {
  return name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

