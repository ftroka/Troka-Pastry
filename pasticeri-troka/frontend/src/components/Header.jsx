import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context.jsx';

export default function Header() {
  const { user, isStaff, logout } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header className="header">
      <div className="container header-row">
        <Link to="/" className="brand" onClick={close}>
          <span className="brand-mark">T</span>
          <span>Pasticeri <strong>Troka</strong></span>
        </Link>

        <button className="burger" aria-label="Menyja" aria-expanded={open} onClick={() => setOpen(!open)}>☰</button>

        <nav className={`nav ${open ? 'open' : ''}`} onClick={close}>
          <NavLink to="/" end>Kryefaqja</NavLink>
          <NavLink to="/menuja">Menuja</NavLink>
          <Link to={{ pathname, hash: '#rreth-nesh' }}>Rreth nesh</Link>
          {user && <NavLink to="/porosite-e-mia">Porositë e mia</NavLink>}
          {isStaff && <NavLink to="/admin">Paneli</NavLink>}
          {user
            ? <button className="link-btn nav-login" onClick={logout}>Dil ({user.fullName.split(' ')[0]})</button>
            : <NavLink to="/hyr" className="nav-login">Hyr</NavLink>}
        </nav>
      </div>
    </header>
  );
}
