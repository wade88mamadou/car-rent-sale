import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiFetch, getRole } from '../api';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000';

function formatMoney(value) {
  if (value === null || value === undefined || value === '') return 'N/A';
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(num);
}

function daysBetween(start, end) {
  if (!start || !end) return null;
  const s = new Date(`${start}T00:00:00`);
  const e = new Date(`${end}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return null;
  const diff = e.getTime() - s.getTime();
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
  return days > 0 ? days : null;
}

function mediaUrl(path) {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return `${API_BASE}${path}`;
}

export default function CarDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const role = getRole();

  const [car, setCar] = useState(null);
  const [type, setType] = useState('BUY');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    apiFetch(`/api/cars/${id}/`)
      .then(setCar)
      .catch((e) => setErr(String(e.message || e)));
  }, [id]);

  const activePriceLabel = type === 'BUY' ? "Prix d'achat" : 'Prix / jour';
  const activePriceValue = type === 'BUY' ? car?.price_sale : car?.price_per_day;

  const rentDays = useMemo(() => daysBetween(startDate, endDate), [startDate, endDate]);

  const rentTotal = useMemo(() => {
    if (type !== 'RENT') return null;
    const perDay = Number(car?.price_per_day);
    if (!Number.isFinite(perDay) || !rentDays) return null;
    return perDay * rentDays;
  }, [type, car, rentDays]);

  const submit = async (e) => {
    e.preventDefault();
    setErr(null);
    setMsg(null);

    if (role === 'ADMIN') {
      setErr('Compte admin : vous ne pouvez pas créer une demande.');
      return;
    }

    if (type === 'RENT') {
      if (!startDate || !endDate) {
        setErr('Veuillez renseigner une date de début et une date de fin.');
        return;
      }
      if (!rentDays) {
        setErr('Dates invalides : la date de fin doit être après la date de début.');
        return;
      }
    }

    try {
      const body = { car: Number(id), request_type: type, note };
      if (type === 'RENT') {
        body.start_date = startDate;
        body.end_date = endDate;
      }
      await apiFetch('/api/requests/', { method: 'POST', body });
      setMsg('Demande envoyée ✅');
      setTimeout(() => nav('/requests'), 700);
    } catch (e2) {
      setErr(String(e2.message || e2));
    }
  };

  if (err) {
    return (
      <div className="container">
        <div className="panel"><div className="error">{err}</div></div>
      </div>
    );
  }
  if (!car) {
    return (
      <div className="container">
        <div className="panel">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="panel">
        <div style={{ display: 'grid', gridTemplateColumns: car.image ? '340px 1fr' : '1fr', gap: 16, alignItems: 'start' }}>
          {car.image && <img className="carImgLarge" src={mediaUrl(car.image)} alt={car.title} />}

          <div>
            <h2 style={{ marginTop: 0 }}>{car.title}</h2>
            <p className="sub" style={{ marginTop: 6 }}>{car.brand} {car.model} — {car.year}</p>

            <div className="badges" style={{ marginTop: 10 }}>
              <span className="badge badgeAccent">{car.status}</span>
              <span className="badge">{car.purpose}</span>
            </div>

            <div className="prices" style={{ marginTop: 12 }}>
              <div className="price">{activePriceLabel} : <strong>{formatMoney(activePriceValue)}</strong></div>

              {type === 'RENT' && (
                <div className="price" style={{ color: 'var(--muted)' }}>
                  {rentDays ? (
                    <>Durée: <strong>{rentDays}</strong> jour(s) — Total estimé: <strong>{formatMoney(rentTotal)}</strong></>
                  ) : (
                    <>Choisis les dates pour voir le total estimé</>
                  )}
                </div>
              )}

              <div className="price" style={{ color: 'var(--muted)' }}>
                (Vente: {formatMoney(car.price_sale)} | /jour: {formatMoney(car.price_per_day)})
              </div>
            </div>
          </div>
        </div>

        <hr style={{ margin: '18px 0', borderColor: 'rgba(27,43,68,0.7)' }} />

        <h3 style={{ marginTop: 0 }}>Faire une demande</h3>

        {role === 'ADMIN' ? (
          <div className="meta"><span>Compte admin : vous ne pouvez pas créer une demande.</span></div>
        ) : (
          <form onSubmit={submit} style={{ display: 'grid', gap: 10, maxWidth: 520 }}>
            <select className="select" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="BUY">Achat</option>
              <option value="RENT">Location</option>
            </select>

            {type === 'RENT' && (
              <>
                <input className="input" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                <input className="input" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </>
            )}

            <textarea
              className="input"
              rows={4}
              placeholder="Note (optionnel)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />

            <button className="button" type="submit">Envoyer</button>
          </form>
        )}

        {msg && <div className="meta" style={{ marginTop: 12 }}><span style={{ color: 'var(--accent)' }}>{msg}</span></div>}
      </div>
    </div>
  );
}
