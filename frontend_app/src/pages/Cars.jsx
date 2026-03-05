import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, getToken } from '../api';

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

function mediaUrl(path) {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  // DRF renvoie souvent "/media/..."
  return `${API_BASE}${path}`;
}

export default function Cars() {
  const [cars, setCars] = useState([]);
  const [q, setQ] = useState('');
  const [purpose, setPurpose] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [sortBy, setSortBy] = useState('NEW');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const token = getToken();

  const loadCars = () => {
    setLoading(true);
    setError(null);
    apiFetch('/api/cars/')
      .then((data) => setCars(Array.isArray(data) ? data : []))
      .catch((e) => setError(String(e.message || e)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCars();
  }, []);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();

    let list = cars.filter((c) => {
      const matchesText =
        !query || `${c.title} ${c.brand} ${c.model} ${c.year}`.toLowerCase().includes(query);

      const matchesPurpose = purpose === 'ALL' ? true : c.purpose === purpose;
      const matchesStatus = status === 'ALL' ? true : c.status === status;

      return matchesText && matchesPurpose && matchesStatus;
    });

    const numOrInf = (v) => {
      const n = Number(v);
      return Number.isFinite(n) ? n : Number.POSITIVE_INFINITY;
    };

    if (sortBy === 'YEAR_DESC') {
      list.sort((a, b) => Number(b.year) - Number(a.year));
    } else if (sortBy === 'PRICE_SALE_ASC') {
      list.sort((a, b) => numOrInf(a.price_sale) - numOrInf(b.price_sale));
    } else if (sortBy === 'PRICE_DAY_ASC') {
      list.sort((a, b) => numOrInf(a.price_per_day) - numOrInf(b.price_per_day));
    } else {
      list.sort((a, b) => Number(b.id) - Number(a.id));
    }

    return list;
  }, [cars, q, purpose, status, sortBy]);

  return (
    <div className="container">
      <div className="panel">
        <div className="filters">
          <input
            className="input"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Rechercher : titre, marque, modèle, année..."
          />

          <select className="select" value={purpose} onChange={(e) => setPurpose(e.target.value)}>
            <option value="ALL">Tous (purpose)</option>
            <option value="SALE">Vente</option>
            <option value="RENT">Location</option>
            <option value="BOTH">Vente + Location</option>
          </select>

          <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="ALL">Tous (status)</option>
            <option value="AVAILABLE">Disponible</option>
            <option value="RESERVED">Réservée</option>
            <option value="SOLD">Vendue</option>
            <option value="MAINTENANCE">Maintenance</option>
          </select>

          <select className="select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="NEW">Tri: récents</option>
            <option value="YEAR_DESC">Tri: année (desc)</option>
            <option value="PRICE_SALE_ASC">Tri: prix vente (asc)</option>
            <option value="PRICE_DAY_ASC">Tri: prix/jour (asc)</option>
          </select>

          <button className="button" onClick={loadCars}>Rafraîchir</button>
        </div>

        <div className="meta">
          <span>{loading ? 'Chargement...' : `${filtered.length} voiture(s)`}</span>
          <span style={{ color: 'var(--muted)' }}>
            {token
              ? 'Connecté : tu peux voir le détail et faire une demande.'
              : 'Visiteur : tu peux voir les voitures. Login requis pour demander.'}
          </span>
        </div>

        {error && <div className="error">{error}</div>}

        <div className="grid">
          {filtered.map((c) => (
            <div key={c.id} className="card">
              {c.image && (
                <img
                  className="carImg"
                  src={mediaUrl(c.image)}
                  alt={c.title}
                  loading="lazy"
                />
              )}

              <h3 className="cardTitle">{c.title}</h3>
              <p className="cardSub">{c.brand} {c.model} — {c.year}</p>

              <div className="badges">
                <span className="badge badgeAccent">{c.status}</span>
                <span className="badge">{c.purpose}</span>
              </div>

              <div className="prices">
                <div className="price">Vente : <strong>{formatMoney(c.price_sale)}</strong></div>
                <div className="price">/jour : <strong>{formatMoney(c.price_per_day)}</strong></div>
              </div>

              <div style={{ marginTop: 12 }}>
                {token ? (
                  <Link className="buttonLink" to={`/cars/${c.id}`}>Voir détail / Demander</Link>
                ) : (
                  <span className="hint">Login requis pour demander</span>
                )}
              </div>
            </div>
          ))}
        </div>

        {!loading && !error && filtered.length === 0 && (
          <div className="meta" style={{ marginTop: 14 }}>
            <span>Aucun résultat. Change la recherche ou les filtres.</span>
          </div>
        )}
      </div>
    </div>
  );
}
