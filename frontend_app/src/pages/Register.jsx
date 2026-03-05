import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch } from '../api';

export default function Register() {
  const nav = useNavigate();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    setBusy(true);
    try {
      await apiFetch('/api/auth/register/', {
        method: 'POST',
        body: { username, email, password },
      });
      setMsg('Compte créé ✅ Tu peux te connecter.');
      setTimeout(() => nav('/login'), 700);
    } catch (e2) {
      setErr(String(e2.message || e2));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container">
      <div className="panel" style={{ maxWidth: 560, margin: '0 auto' }}>
        <h2 style={{ marginTop: 0 }}>Register</h2>
        <form onSubmit={submit} style={{ display: 'grid', gap: 10 }}>
          <input className="input" placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} />
          <input className="input" placeholder="Email (optionnel)" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className="input" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className="button" disabled={busy} type="submit">Créer</button>
        </form>
        {msg && <div className="meta" style={{ marginTop: 10 }}><span style={{ color: 'var(--accent)' }}>{msg}</span></div>}
        {err && <div className="error" style={{ marginTop: 10 }}>{err}</div>}
        <div className="meta" style={{ marginTop: 10 }}>
          <span>Déjà un compte ?</span> <Link className="navLink" to="/login">Login</Link>
        </div>
      </div>
    </div>
  );
}
