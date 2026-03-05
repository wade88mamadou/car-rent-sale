import { useEffect, useState } from 'react';
import { apiFetch } from '../api';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000';

const emptyForm = {
  title: '',
  brand: '',
  model: '',
  year: 2024,
  price_sale: '',
  price_per_day: '',
  purpose: 'BOTH',
  status: 'AVAILABLE',
  image: null,
};

function mediaUrl(path) {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return `${API_BASE}${path}`;
}

export default function AdminCars() {
  const [cars, setCars] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () => {
    setErr(null);
    apiFetch('/api/cars/')
      .then((data) => setCars(Array.isArray(data) ? data : []))
      .catch((e) => setErr(String(e.message || e)));
  };

  useEffect(() => {
    load();
  }, []);

  const startEdit = (c) => {
    setEditingId(c.id);
    setForm({
      title: c.title || '',
      brand: c.brand || '',
      model: c.model || '',
      year: c.year || 2024,
      price_sale: c.price_sale ?? '',
      price_per_day: c.price_per_day ?? '',
      purpose: c.purpose || 'BOTH',
      status: c.status || 'AVAILABLE',
      image: null,
      _existingImage: c.image || null,
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(emptyForm);
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);

    try {
      // Règles UX: si purpose = SALE => prix vente obligatoire ; RENT => prix/jour obligatoire ; BOTH => les deux
      const saleRequired = form.purpose === 'SALE' || form.purpose === 'BOTH';
      const rentRequired = form.purpose === 'RENT' || form.purpose === 'BOTH';

      if (saleRequired && (form.price_sale === '' || form.price_sale === null)) {
        throw new Error('Prix vente obligatoire pour purpose SALE/BOTH.');
      }
      if (rentRequired && (form.price_per_day === '' || form.price_per_day === null)) {
        throw new Error('Prix / jour obligatoire pour purpose RENT/BOTH.');
      }

      // Si image fournie -> multipart/form-data
      if (form.image) {
        const fd = new FormData();
        fd.append('title', form.title);
        fd.append('brand', form.brand);
        fd.append('model', form.model);
        fd.append('year', String(form.year));
        if (form.price_sale !== '') fd.append('price_sale', String(form.price_sale));
        if (form.price_per_day !== '') fd.append('price_per_day', String(form.price_per_day));
        fd.append('purpose', form.purpose);
        fd.append('status', form.status);
        fd.append('image', form.image);

        if (editingId) {
          await apiFetch(`/api/cars/${editingId}/`, { method: 'PATCH', body: fd });
        } else {
          await apiFetch('/api/cars/', { method: 'POST', body: fd });
        }
      } else {
        // Sinon JSON classique
        const payload = {
          title: form.title,
          brand: form.brand,
          model: form.model,
          year: Number(form.year),
          price_sale: form.price_sale === '' ? null : form.price_sale,
          price_per_day: form.price_per_day === '' ? null : form.price_per_day,
          purpose: form.purpose,
          status: form.status,
        };

        if (editingId) {
          await apiFetch(`/api/cars/${editingId}/`, { method: 'PATCH', body: payload });
        } else {
          await apiFetch('/api/cars/', { method: 'POST', body: payload });
        }
      }

      cancelEdit();
      load();
    } catch (e2) {
      setErr(String(e2.message || e2));
    } finally {
      setBusy(false);
    }
  };

  const del = async (id) => {
    if (!window.confirm('Supprimer cette voiture ?')) return;
    setBusy(true);
    setErr(null);
    try {
      await apiFetch(`/api/cars/${id}/`, { method: 'DELETE' });
      load();
    } catch (e2) {
      setErr(String(e2.message || e2));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container">
      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <h2 style={{ margin: 0 }}>Admin — Voitures (CRUD)</h2>
          <button className="button" onClick={load} disabled={busy}>Rafraîchir</button>
        </div>

        {err && <div className="error" style={{ marginTop: 12 }}>{err}</div>}

        <hr style={{ margin: '16px 0', borderColor: 'rgba(27,43,68,0.7)' }} />

        <h3 style={{ marginTop: 0 }}>{editingId ? `Modifier voiture #${editingId}` : 'Ajouter une voiture'}</h3>

        <form onSubmit={submit} style={{ display: 'grid', gap: 10 }}>
          <input className="input" placeholder="Titre" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <input className="input" placeholder="Marque" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />
            <input className="input" placeholder="Modèle" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
            <input className="input" type="number" placeholder="Année" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} />
            <input className="input" placeholder="Prix vente" value={form.price_sale} onChange={(e) => setForm({ ...form, price_sale: e.target.value })} />
            <input className="input" placeholder="Prix / jour" value={form.price_per_day} onChange={(e) => setForm({ ...form, price_per_day: e.target.value })} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <select className="select" value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })}>
              <option value="SALE">Vente</option>
              <option value="RENT">Location</option>
              <option value="BOTH">Vente + Location</option>
            </select>

            <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="AVAILABLE">AVAILABLE</option>
              <option value="RESERVED">RESERVED</option>
              <option value="SOLD">SOLD</option>
              <option value="MAINTENANCE">MAINTENANCE</option>
            </select>
          </div>

          <div style={{ display: 'grid', gap: 8 }}>
            <div className="meta"><span>Image (optionnelle)</span></div>
            <input
              className="input"
              type="file"
              accept="image/*"
              onChange={(e) => setForm({ ...form, image: e.target.files?.[0] || null })}
            />
            {form._existingImage && !form.image && (
              <div className="meta"><span>Image actuelle :</span></div>
            )}
            {form._existingImage && !form.image && (
              <img className="carImg" src={mediaUrl(form._existingImage)} alt="car" />
            )}
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="button" type="submit" disabled={busy}>{editingId ? 'Enregistrer' : 'Créer'}</button>
            {editingId && (
              <button className="button" type="button" onClick={cancelEdit} disabled={busy}>Annuler</button>
            )}
          </div>

          <div className="meta">
            <span>
              Règle: SALE/BOTH ⇒ prix vente requis • RENT/BOTH ⇒ prix/jour requis.
            </span>
          </div>
        </form>

        <hr style={{ margin: '16px 0', borderColor: 'rgba(27,43,68,0.7)' }} />

        <h3 style={{ marginTop: 0 }}>Liste</h3>

        <div className="grid">
          {cars.map((c) => (
            <div key={c.id} className="card">
              {c.image && <img className="carImg" src={mediaUrl(c.image)} alt={c.title} />}
              <h3 className="cardTitle">{c.title}</h3>
              <p className="cardSub">{c.brand} {c.model} — {c.year}</p>

              <div className="badges">
                <span className="badge badgeAccent">{c.status}</span>
                <span className="badge">{c.purpose}</span>
              </div>

              <div className="meta" style={{ marginTop: 10 }}>
                <span>Vente: {c.price_sale ?? 'N/A'} | /jour: {c.price_per_day ?? 'N/A'}</span>
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
                <button className="button" onClick={() => startEdit(c)} disabled={busy}>Éditer</button>
                <button className="button" onClick={() => del(c.id)} disabled={busy}>Supprimer</button>
              </div>
            </div>
          ))}
        </div>

        {cars.length === 0 && (
          <div className="meta" style={{ marginTop: 12 }}>
            <span>Aucune voiture. Ajoute-en une via le formulaire.</span>
          </div>
        )}
      </div>
    </div>
  );
}
