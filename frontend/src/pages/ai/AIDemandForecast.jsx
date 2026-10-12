import NativeAIControls from "../../components/NativeAIControls.jsx";
import React, { useState } from 'react';
import api from '../../api';
import toast from 'react-hot-toast';
import AIResponseDisplay from '../../components/AIResponseDisplay';
import { FiTrendingUp } from 'react-icons/fi';

export default function AIDemandForecast() {
  const [form, setForm] = useState({ category: '', location: '', time_period: 'Next 3 months' });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true);
    try { const { data } = await api.post('/ai/demand-forecast', form); setResult(data); }
    catch (err) { toast.error(err.response?.data?.error || 'Failed'); } finally { setLoading(false); }
  };

  return (
    <NativeAIControls busy={loading} context="EquipmentRentalPlatform"><div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center"><FiTrendingUp className="text-white" size={24} /></div>
        <div><h1 className="text-2xl font-bold">AI Demand Forecast</h1><p className="text-gray-500">Predict rental demand and market trends</p></div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div><label className="block text-sm font-medium mb-1">Category</label>
              <select data-ai-field={"category"} value={form.category} onChange={e => setForm({...form, category: e.target.value})} className="w-full px-3 py-2 border rounded-lg">
                <option value="">All Categories</option><option>Construction</option><option>Landscaping</option><option>Industrial</option><option>Events</option><option>Technology</option><option>Transportation</option>
              </select></div>
            <div><label className="block text-sm font-medium mb-1">Location</label><input data-ai-field={"location"} value={form.location} onChange={e => setForm({...form, location: e.target.value})} className="w-full px-3 py-2 border rounded-lg" placeholder="e.g., Northeast US" /></div>
            <div><label className="block text-sm font-medium mb-1">Time Period</label>
              <select data-ai-field={"time_period"} value={form.time_period} onChange={e => setForm({...form, time_period: e.target.value})} className="w-full px-3 py-2 border rounded-lg">
                <option>Next month</option><option>Next 3 months</option><option>Next 6 months</option><option>Next year</option>
              </select></div>
          </div>
          <button type="submit" disabled={loading} className="px-6 py-3 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50">{loading ? 'Forecasting...' : 'Generate Forecast'}</button>
        </form>
      </div>
      <AIResponseDisplay response={result?.analysis} loading={loading} type="demand-forecast" />
    </div></NativeAIControls>
  );
}
