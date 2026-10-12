import NativeAIControls from "../../components/NativeAIControls.jsx";
import React, { useState } from 'react';
import api from '../../api';
import toast from 'react-hot-toast';
import AIResponseDisplay from '../../components/AIResponseDisplay';
import { FiBarChart2 } from 'react-icons/fi';

export default function AIFleetAnalytics() {
  const [form, setForm] = useState({ owner_id: '', window_days: 90 });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      const payload = { window_days: parseInt(form.window_days, 10) || 90 };
      if (form.owner_id) payload.owner_id = parseInt(form.owner_id, 10);
      const { data } = await api.post('/ai/fleet-analytics', payload);
      setResult(data);
    } catch (err) {
      const status = err.response?.status;
      if (status === 503) toast.error('AI service unavailable (OPENROUTER_API_KEY not configured)');
      else toast.error(err.response?.data?.error || 'Failed');
    } finally { setLoading(false); }
  };

  return (
    <NativeAIControls busy={loading} context="EquipmentRentalPlatform"><div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-xl flex items-center justify-center"><FiBarChart2 className="text-white" size={24} /></div>
        <div><h1 className="text-2xl font-bold">AI Fleet Analytics</h1><p className="text-gray-500">Utilization trends, idle time and revenue concentration</p></div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Owner ID (blank = me)</label>
              <input data-ai-field={"owner_id"} value={form.owner_id} onChange={e => setForm({ ...form, owner_id: e.target.value })} className="w-full px-3 py-2 border rounded-lg" placeholder="leave empty for current user" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Window (days)</label>
              <input data-ai-field={"window_days"} type="number" min="1" max="365" value={form.window_days} onChange={e => setForm({ ...form, window_days: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
            </div>
          </div>
          <button type="submit" disabled={loading} className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-cyan-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50">{loading ? 'Analyzing...' : 'Run Fleet Analytics'}</button>
        </form>
      </div>
      <AIResponseDisplay response={result?.analytics} loading={loading} type="fleet-analytics" />
    </div></NativeAIControls>
  );
}
