import NativeAIControls from "../../components/NativeAIControls.jsx";
import React, { useState } from 'react';
import api from '../../api';
import toast from 'react-hot-toast';
import AIResponseDisplay from '../../components/AIResponseDisplay';
import { FiTrendingUp } from 'react-icons/fi';

export default function AIDynamicSeasonalPricing() {
  const [form, setForm] = useState({ equipment_id: '', category: '', region: '' });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.equipment_id && !form.category) {
      toast.error('Provide an equipment_id or a category');
      return;
    }
    setLoading(true);
    try {
      const payload = {};
      if (form.equipment_id) payload.equipment_id = parseInt(form.equipment_id, 10);
      if (form.category) payload.category = form.category;
      if (form.region) payload.region = form.region;
      const { data } = await api.post('/ai/dynamic-seasonal-pricing', payload);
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
        <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center">
          <FiTrendingUp className="text-white" size={24} />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Dynamic Seasonal Pricing</h1>
          <p className="text-gray-500">Demand-aware seasonal price multipliers</p>
        </div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Equipment ID</label>
              <input data-ai-field={"equipment_id"} value={form.equipment_id} onChange={e => setForm({ ...form, equipment_id: e.target.value })} className="w-full px-3 py-2 border rounded-lg" placeholder="e.g. 12" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Category</label>
              <input data-ai-field={"category"} value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 border rounded-lg" placeholder="e.g. excavator" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Region</label>
              <input data-ai-field={"region"} value={form.region} onChange={e => setForm({ ...form, region: e.target.value })} className="w-full px-3 py-2 border rounded-lg" placeholder="e.g. Northeast US" />
            </div>
          </div>
          <button type="submit" disabled={loading} className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50">
            {loading ? 'Analyzing...' : 'Recommend Seasonal Pricing'}
          </button>
        </form>
      </div>
      <AIResponseDisplay response={result?.analysis} loading={loading} type="dynamic-seasonal-pricing" />
    </div></NativeAIControls>
  );
}
