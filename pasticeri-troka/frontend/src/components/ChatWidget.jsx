import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';

const START = [
  { from: 'bot', text: 'Përshëndetje! Jam asistenti i Pasticeri Troka 🍰 Pyetni për embëlsirat, çmimet, tortat, dërgesën ose orarin.' },
];
const START_SUGGESTIONS = ['Çfarë embëlsirash keni?', 'Si bëhet dërgesa?', 'Orari i punës', 'Dua një tortë për ditëlindje'];

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState(START);
  const [suggestions, setSuggestions] = useState(START_SUGGESTIONS);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, open]);

  async function send(message) {
    const m = message.trim();
    if (!m || busy) return;
    setMsgs((cur) => [...cur, { from: 'me', text: m }]);
    setText('');
    setBusy(true);
    try {
      const r = await api('/chat', { method: 'POST', body: { message: m }, auth: false });
      setMsgs((cur) => [...cur, { from: 'bot', text: r.reply }]);
      if (r.suggestions?.length) setSuggestions(r.suggestions);
    } catch {
      setMsgs((cur) => [...cur, { from: 'bot', text: 'Më vjen keq, ndodhi një gabim. Ju lutem na telefononi në +355692504646.' }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {!open && (
        <button className="chat-fab" onClick={() => setOpen(true)} aria-label="Hap bisedën">💬 Pyet ne</button>
      )}
      {open && (
        <section className="chat" aria-label="Biseda me asistentin">
          <header className="chat-head">
            <strong>Asistenti Troka</strong>
            <button onClick={() => setOpen(false)} aria-label="Mbyll">✕</button>
          </header>
          <div className="chat-body">
            {msgs.map((m, i) => (
              <div key={i} className={`bubble ${m.from}`}>{m.text}</div>
            ))}
            {busy && <div className="bubble bot">…</div>}
            <div ref={endRef} />
          </div>
          <div className="chat-suggest">
            {suggestions.map((s) => <button key={s} onClick={() => send(s)}>{s}</button>)}
          </div>
          <form className="chat-input" onSubmit={(e) => { e.preventDefault(); send(text); }}>
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Shkruani pyetjen tuaj…" maxLength={500} />
            <button className="btn small" disabled={busy}>Dërgo</button>
          </form>
        </section>
      )}
    </>
  );
}
