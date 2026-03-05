import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { apiFetch, setAuth } from '../api';

export default function Login() {
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const next = sp.get('next') || '/cars';

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      const data = await apiFetch('/api/auth/login/', {
        method: 'POST',
        body: { username, password },
      });
      // data: { token, username, role }
      setAuth(data);
      nav(next, { replace: true });
    } catch (e2) {
      setErr(String(e2.message || e2));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container">
      <div className="panel" style={{ maxWidth: 560, margin: '0 auto' }}>
        <h2 style={{ marginTop: 0 }}>Login</h2>
        <form onSubmit={submit} style={{ display: 'grid', gap: 10 }}>
          <input className="input" placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} />
          <input className="input" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className="button" disabled={busy} type="submit">Se connecter</button>
        </form>
        {err && <div className="error" style={{ marginTop: 10 }}>{err}</div>}
        <div className="meta" style={{ marginTop: 10 }}>
          <span>Pas de compte ?</span> <Link className="navLink" to="/register">Créer un compte</Link>
        </div>
      </div>
    </div>
  );
}
