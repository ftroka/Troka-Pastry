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
        {product.imageUrl
          ? <img src={product.imageUrl} alt={product.name} loading="lazy" />
          : <span aria-hidden="true">{EMOJI[product.type] || '🍰'}</span>}
      </div>
      <div className="product-body">
        <h3>{product.name}</h3>
        {product.description && <p className="muted">{product.description}</p>}
        {product.leadTimeHours > 0 && (
          <p className="tag">Porosi {Math.round(product.leadTimeHours / 24) || 1} ditë përpara</p>
        )}
        <div className="product-foot">
          <strong>{lek(product.price)}</strong>
          <button className="btn small" onClick={onAdd}>{added ? '✓ U shtua' : 'Shto'}</button>
        </div>
      </div>
    </article>
  );
}
