import { useEffect, useState } from 'react';
import { apiFetch } from '../api';

export default function AdminRequests() {
  const [reqs, setReqs] = useState([]);
  const [err, setErr] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = () => {
    setErr(null);
    apiFetch('/api/requests/')
      .then((data) => setReqs(Array.isArray(data) ? data : []))
      .catch((e) => setErr(String(e.message || e)));
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id, status) => {
    setBusyId(id);
    setErr(null);
    try {
      await apiFetch(`/api/requests/${id}/`, { method: 'PATCH', body: { status } });
      load();
    } catch (e) {
      setErr(String(e.message || e));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="container">
      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <h2 style={{ margin: 0 }}>Admin — Demandes</h2>
          <button className="button" onClick={load}>Rafraîchir</button>
        </div>

        {err && <div className="error" style={{ marginTop: 10 }}>{err}</div>}

        <div style={{ marginTop: 12 }}>
          {reqs.length === 0 ? (
            <div className="meta"><span>Aucune demande.</span></div>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {reqs.map((r) => (
                <div key={r.id} className="card">
                  <h3 className="cardTitle" style={{ marginBottom: 4 }}>#{r.id} — {r.car_title}</h3>
                  <div className="cardSub">
                    Type: <b>{r.request_type}</b> {r.start_date ? `(${r.start_date} → ${r.end_date})` : ''}
                  </div>

                  <div className="badges" style={{ marginTop: 10 }}>
                    <span className="badge badgeAccent">{r.status}</span>
                  </div>

                  {r.note && <div className="meta" style={{ marginTop: 8 }}><span>Note: {r.note}</span></div>}

                  <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
                    <button className="button" disabled={busyId === r.id} onClick={() => updateStatus(r.id, 'APPROVED')}>Approuver</button>
                    <button className="button" disabled={busyId === r.id} onClick={() => updateStatus(r.id, 'REJECTED')}>Rejeter</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
