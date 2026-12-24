import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context.jsx';

export default function Auth({ mode }) {
  const isLogin = mode === 'login';
  const { login, register } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const r = isLogin ? await login(form.email, form.password) : await register(form);
      nav(r.role === 'CUSTOMER' ? '/menuja' : '/admin');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container section narrow">
      <form className="card form" onSubmit={submit}>
        <h1>{isLogin ? 'Hyr' : 'Regjistrohu'}</h1>
        {!isLogin && <label>Emri dhe mbiemri<input required value={form.fullName} onChange={set('fullName')} /></label>}
        <label>Email<input required type="email" value={form.email} onChange={set('email')} autoComplete="email" /></label>
        {!isLogin && <label>Telefoni<input type="tel" value={form.phone} onChange={set('phone')} /></label>}
        <label>Fjalëkalimi{!isLogin && ' (të paktën 8 shkronja)'}
          <input required type="password" minLength={isLogin ? 1 : 8} value={form.password} onChange={set('password')}
            autoComplete={isLogin ? 'current-password' : 'new-password'} />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? '…' : isLogin ? 'Hyr' : 'Krijo llogarinë'}</button>
        <p className="muted center">
          {isLogin ? <>Nuk keni llogari? <Link to="/regjistrohu">Regjistrohu</Link></>
                   : <>Keni llogari? <Link to="/hyr">Hyr</Link></>}
        </p>
      </form>
    </div>
  );
}
