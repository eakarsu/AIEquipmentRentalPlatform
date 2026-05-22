import React, { useEffect, useState } from 'react';
import api from '../api';
import { FiDollarSign, FiPlus, FiTrash2, FiEdit2, FiCheck, FiX } from 'react-icons/fi';

const empty = { category: '', day_rate: 0, week_rate: 0, month_rate: 0, notes: '' };

export default function PricingRulesEditor() {
  const [rules, setRules] = useState([]);
  const [draft, setDraft] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const [edit, setEdit] = useState(empty);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  const load = async () => {
    setLoading(true); setErr('');
    try {
      const { data } = await api.get('/custom-views/pricing-rules');
      setRules(data.rules || []);
    } catch (e) {
      setErr(e.response?.data?.error || e.message);
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const create = async () => {
    if (!draft.category) return;
    try {
      await api.post('/custom-views/pricing-rules', draft);
      setDraft(empty);
      load();
    } catch (e) { setErr(e.response?.data?.error || e.message); }
  };

  const startEdit = (r) => { setEditingId(r.id); setEdit({ ...r }); };
  const cancelEdit = () => { setEditingId(null); setEdit(empty); };
  const saveEdit = async () => {
    try {
      await api.put(`/custom-views/pricing-rules/${editingId}`, edit);
      cancelEdit();
      load();
    } catch (e) { setErr(e.response?.data?.error || e.message); }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this pricing rule?')) return;
    try {
      await api.delete(`/custom-views/pricing-rules/${id}`);
      load();
    } catch (e) { setErr(e.response?.data?.error || e.message); }
  };

  return (
    <div className="bg-white rounded-2xl shadow p-5 border border-slate-200">
      <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-4">
        <FiDollarSign /> Pricing & Category Rules (CRUD)
      </h3>
      {err && <p className="text-red-600 text-sm mb-2">{err}</p>}

      {/* Create row */}
      <div className="grid grid-cols-1 md:grid-cols-6 gap-2 items-end mb-4 p-3 bg-slate-50 rounded-lg">
        <div className="md:col-span-2">
          <label className="text-xs text-slate-500">Category</label>
          <input value={draft.category} onChange={e => setDraft({ ...draft, category: e.target.value })}
            className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm" placeholder="e.g. Aerial" />
        </div>
        <div>
          <label className="text-xs text-slate-500">Day $</label>
          <input type="number" value={draft.day_rate} onChange={e => setDraft({ ...draft, day_rate: e.target.value })}
            className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm" />
        </div>
        <div>
          <label className="text-xs text-slate-500">Week $</label>
          <input type="number" value={draft.week_rate} onChange={e => setDraft({ ...draft, week_rate: e.target.value })}
            className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm" />
        </div>
        <div>
          <label className="text-xs text-slate-500">Month $</label>
          <input type="number" value={draft.month_rate} onChange={e => setDraft({ ...draft, month_rate: e.target.value })}
            className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm" />
        </div>
        <button onClick={create} className="bg-indigo-600 text-white rounded px-3 py-1.5 text-sm flex items-center gap-1 justify-center">
          <FiPlus /> Add
        </button>
      </div>

      {loading ? <p className="text-slate-500 text-sm">Loading…</p> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-100 text-slate-700">
              <tr>
                <th className="text-left p-2">Category</th>
                <th className="text-right p-2">Day</th>
                <th className="text-right p-2">Week</th>
                <th className="text-right p-2">Month</th>
                <th className="text-left p-2">Notes</th>
                <th className="p-2 w-24">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rules.map(r => editingId === r.id ? (
                <tr key={r.id} className="border-b bg-amber-50">
                  <td className="p-2"><input value={edit.category} onChange={e => setEdit({ ...edit, category: e.target.value })} className="border rounded px-1 py-0.5 w-28" /></td>
                  <td className="p-2"><input type="number" value={edit.day_rate} onChange={e => setEdit({ ...edit, day_rate: e.target.value })} className="border rounded px-1 py-0.5 w-20 text-right" /></td>
                  <td className="p-2"><input type="number" value={edit.week_rate} onChange={e => setEdit({ ...edit, week_rate: e.target.value })} className="border rounded px-1 py-0.5 w-20 text-right" /></td>
                  <td className="p-2"><input type="number" value={edit.month_rate} onChange={e => setEdit({ ...edit, month_rate: e.target.value })} className="border rounded px-1 py-0.5 w-20 text-right" /></td>
                  <td className="p-2"><input value={edit.notes || ''} onChange={e => setEdit({ ...edit, notes: e.target.value })} className="border rounded px-1 py-0.5 w-full" /></td>
                  <td className="p-2 flex gap-1">
                    <button onClick={saveEdit} className="text-green-600"><FiCheck /></button>
                    <button onClick={cancelEdit} className="text-slate-500"><FiX /></button>
                  </td>
                </tr>
              ) : (
                <tr key={r.id} className="border-b hover:bg-slate-50">
                  <td className="p-2 font-medium">{r.category}</td>
                  <td className="p-2 text-right">${Number(r.day_rate).toFixed(2)}</td>
                  <td className="p-2 text-right">${Number(r.week_rate).toFixed(2)}</td>
                  <td className="p-2 text-right">${Number(r.month_rate).toFixed(2)}</td>
                  <td className="p-2 text-xs text-slate-600">{r.notes}</td>
                  <td className="p-2 flex gap-2">
                    <button onClick={() => startEdit(r)} className="text-indigo-600"><FiEdit2 /></button>
                    <button onClick={() => remove(r.id)} className="text-red-600"><FiTrash2 /></button>
                  </td>
                </tr>
              ))}
              {rules.length === 0 && <tr><td colSpan={6} className="text-center text-slate-400 p-4">No rules yet</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
