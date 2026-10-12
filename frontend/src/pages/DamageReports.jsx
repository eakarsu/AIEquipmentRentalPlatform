import React, { useEffect, useState } from 'react';
import api from '../api';
import { recordRows } from '../recordPayload';
import toast from 'react-hot-toast';
import { FiAlertOctagon } from 'react-icons/fi';

export default function DamageReports() {
  const [reports, setReports] = useState([]);
  const [rentalId, setRentalId] = useState('');
  const [photoUrls, setPhotoUrls] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const r = await api.get('/damage-reports');
      setReports(recordRows(r.data));
    } catch {}
  };
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const photos = photoUrls.split(',').map(s => s.trim()).filter(Boolean);
      await api.post('/damage-reports', { rental_id: Number(rentalId), photo_urls: photos, description });
      toast.success('Damage report submitted');
      setRentalId(''); setPhotoUrls(''); setDescription('');
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Submit failed');
    } finally { setBusy(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <FiAlertOctagon size={28} className="text-rose-600" />
        <div>
          <h1 className="text-2xl font-bold">Damage Reports</h1>
          <p className="text-gray-500">Submit photos & description; AI estimates repair cost & liability.</p>
        </div>
      </div>

      <form onSubmit={submit} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 grid grid-cols-1 gap-3">
        <label className="flex flex-col text-sm">Rental ID
          <input value={rentalId} onChange={e => setRentalId(e.target.value)} required className="mt-1 border rounded px-2 py-1.5" />
        </label>
        <label className="flex flex-col text-sm">Photo URLs (comma separated)
          <input value={photoUrls} onChange={e => setPhotoUrls(e.target.value)} className="mt-1 border rounded px-2 py-1.5" />
        </label>
        <label className="flex flex-col text-sm">Description
          <textarea value={description} onChange={e => setDescription(e.target.value)} className="mt-1 border rounded px-2 py-1.5 h-24" />
        </label>
        <button className="self-start px-4 py-2 bg-rose-600 text-white rounded" disabled={busy}>{busy ? 'Analyzing...' : 'Submit'}</button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {reports.map(r => (
          <div key={r.id} className="bg-white p-4 rounded-xl border border-gray-100">
            <p className="font-bold">{r.equipment_name} (rental #{r.rental_id})</p>
            <p className="text-sm">Severity: <span className="font-medium">{r.severity}</span></p>
            <p className="text-sm">Estimated cost: <span className="font-medium">${r.estimated_cost_usd ?? 0}</span></p>
            {r.ai_assessment?.summary && <p className="text-sm text-gray-600 mt-2">{r.ai_assessment.summary}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
