import NativeAIControls from "../../components/NativeAIControls.jsx";
import React, { useState } from 'react';
import api from '../../api';
import toast from 'react-hot-toast';
import AIResponseDisplay from '../../components/AIResponseDisplay';
import { FiSearch } from 'react-icons/fi';

export default function AIAgenticMarketplaceSearch() {
  const [form, setForm] = useState({ query: '', budget_per_day: '', window_days: '', location: '', max_results: 10 });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.query.trim()) {
      toast.error('Describe what you need');
      return;
    }
    setLoading(true);
    try {
      const payload = { query: form.query, max_results: parseInt(form.max_results, 10) || 10 };
      if (form.budget_per_day) payload.budget_per_day = parseFloat(form.budget_per_day);
      if (form.window_days) payload.window_days = parseInt(form.window_days, 10);
      if (form.location) payload.location = form.location;
      const { data } = await api.post('/ai/agentic-marketplace-search', payload);
      setResult(data);
    } catch (err) {
      const status = err.response?.status;
      if (status === 503) toast.error('AI service unavailable (OPENROUTER_API_KEY not configured)');
      else toast.error(err.response?.data?.error || 'Failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <NativeAIControls busy={loading} context="EquipmentRentalPlatform"><div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl flex items-center justify-center">
          <FiSearch className="text-white" size={24} />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Agentic Marketplace Search</h1>
          <p className="text-gray-500">Ranked picks + negotiation strategy from a free-text need</p>
        </div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">What do you need?</label>
            <textarea data-ai-field={"query"}
              rows={3}
              value={form.query}
              onChange={e => setForm({ ...form, query: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
              placeholder="e.g. 30 ft scissor lift for a 3-day warehouse retrofit, indoor use only"
            />
          </div>
          <div className="grid grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Budget / day ($)</label>
              <input data-ai-field={"budget_per_day"} type="number" min="0" step="1" value={form.budget_per_day} onChange={e => setForm({ ...form, budget_per_day: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Window (days)</label>
              <input data-ai-field={"window_days"} type="number" min="1" value={form.window_days} onChange={e => setForm({ ...form, window_days: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Location</label>
              <input data-ai-field={"location"} value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} className="w-full px-3 py-2 border rounded-lg" placeholder="optional" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Max results</label>
              <input data-ai-field={"max_results"} type="number" min="1" max="25" value={form.max_results} onChange={e => setForm({ ...form, max_results: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
            </div>
          </div>
          <button type="submit" disabled={loading} className="px-6 py-3 bg-gradient-to-r from-indigo-500 to-indigo-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50">
            {loading ? 'Searching...' : 'Search & Rank'}
          </button>
        </form>
      </div>
      {result?.candidates?.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mt-4">
          <h3 className="font-semibold mb-2">Candidate listings ({result.candidate_count})</h3>
          <ul className="text-sm text-gray-700 space-y-1">
            {result.candidates.map(c => (
              <li key={c.id}>[{c.id}] {c.name} ({c.category}) — ${c.daily_rate}/day, {c.location || 'n/a'}</li>
            ))}
          </ul>
        </div>
      )}
      <AIResponseDisplay response={result?.analysis} loading={loading} type="agentic-marketplace-search" />
    </div></NativeAIControls>
  );
}
