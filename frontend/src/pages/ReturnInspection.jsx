import React, { useEffect, useState } from 'react';
import { FiCheckSquare, FiRefreshCw } from 'react-icons/fi';

const emptyDraft = {
  rental_id: '',
  equipment_name: '',
  customer: '',
  meter_hours_in: 0,
  damage_status: 'none',
  cleaning_required: 'no',
  deposit_hold: 0,
  status: 'review',
};

export default function ReturnInspection() {
  const [rows, setRows] = useState([]);
  const [draft, setDraft] = useState(emptyDraft);

  const load = async () => {
    const token = localStorage.getItem('token');
    const res = await fetch('/api/return-inspection', { headers: { Authorization: `Bearer ${token}` } });
    setRows(await res.json());
  };

  useEffect(() => { load(); }, []);

  const setField = (key, value) => setDraft((current) => ({ ...current, [key]: value }));
  const save = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    await fetch('/api/return-inspection', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(draft),
    });
    setDraft(emptyDraft);
    load();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2"><FiCheckSquare /> Return Inspection</h1>
        <button className="px-3 py-2 rounded bg-slate-800 text-white flex items-center gap-2" onClick={load}><FiRefreshCw /> Refresh</button>
      </div>
      <form className="bg-white rounded-lg shadow p-4 mb-6" onSubmit={save}>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {['rental_id', 'equipment_name', 'customer'].map((key) => (
            <input key={key} className="border rounded px-3 py-2" placeholder={key.replace(/_/g, ' ')} value={draft[key]} onChange={(e) => setField(key, e.target.value)} />
          ))}
          <input className="border rounded px-3 py-2" type="number" placeholder="meter hours" value={draft.meter_hours_in} onChange={(e) => setField('meter_hours_in', Number(e.target.value))} />
          <select className="border rounded px-3 py-2" value={draft.damage_status} onChange={(e) => setField('damage_status', e.target.value)}>
            <option value="none">No damage</option><option value="minor">Minor</option><option value="major">Major</option>
          </select>
          <select className="border rounded px-3 py-2" value={draft.cleaning_required} onChange={(e) => setField('cleaning_required', e.target.value)}>
            <option value="no">No cleaning</option><option value="yes">Cleaning required</option>
          </select>
          <input className="border rounded px-3 py-2" type="number" placeholder="deposit hold" value={draft.deposit_hold} onChange={(e) => setField('deposit_hold', Number(e.target.value))} />
          <button className="bg-indigo-600 text-white rounded px-4 py-2" type="submit">Add Inspection</button>
        </div>
      </form>
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-100"><tr><th className="p-3 text-left">Rental</th><th>Equipment</th><th>Customer</th><th>Hours</th><th>Damage</th><th>Deposit Hold</th><th>Status</th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t"><td className="p-3">{row.rental_id}</td><td>{row.equipment_name}</td><td>{row.customer}</td><td>{row.meter_hours_in}</td><td>{row.damage_status}</td><td>${Number(row.deposit_hold || 0).toLocaleString()}</td><td>{row.status}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
