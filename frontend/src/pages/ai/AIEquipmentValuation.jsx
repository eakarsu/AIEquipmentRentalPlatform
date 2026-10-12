import NativeAIControls from "../../components/NativeAIControls.jsx";
import React, { useState } from 'react';
import api from '../../api';
import toast from 'react-hot-toast';
import AIResponseDisplay from '../../components/AIResponseDisplay';
import { FiTag } from 'react-icons/fi';

export default function AIEquipmentValuation() {
  const [form, setForm] = useState({ equipment_name: '', category: 'Construction', age_years: '', condition: 7, original_price: '', usage_level: 'Moderate' });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true);
    try { const { data } = await api.post('/ai/equipment-valuation', form); setResult(data); }
    catch (err) { toast.error(err.response?.data?.error || 'Failed'); } finally { setLoading(false); }
  };

  return (
    <NativeAIControls busy={loading} context="EquipmentRentalPlatform"><div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-amber-600 rounded-xl flex items-center justify-center"><FiTag className="text-white" size={24} /></div>
        <div><h1 className="text-2xl font-bold">AI Equipment Valuation</h1><p className="text-gray-500">AI-powered equipment value estimation</p></div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium mb-1">Equipment Name</label><input data-ai-field={"equipment_name"} value={form.equipment_name} onChange={e => setForm({...form, equipment_name: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
            <div><label className="block text-sm font-medium mb-1">Category</label>
              <select data-ai-field={"category"} value={form.category} onChange={e => setForm({...form, category: e.target.value})} className="w-full px-3 py-2 border rounded-lg">
                <option>Construction</option><option>Landscaping</option><option>Industrial</option><option>Events</option><option>Technology</option><option>Transportation</option>
              </select></div>
            <div><label className="block text-sm font-medium mb-1">Age (years)</label><input data-ai-field={"age_years"} type="number" value={form.age_years} onChange={e => setForm({...form, age_years: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
            <div><label className="block text-sm font-medium mb-1">Condition (1-10)</label><input data-ai-field={"condition"} type="number" min="1" max="10" value={form.condition} onChange={e => setForm({...form, condition: e.target.value})} className="w-full px-3 py-2 border rounded-lg" /></div>
            <div><label className="block text-sm font-medium mb-1">Original Price ($)</label><input data-ai-field={"original_price"} type="number" value={form.original_price} onChange={e => setForm({...form, original_price: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
            <div><label className="block text-sm font-medium mb-1">Usage Level</label>
              <select data-ai-field={"usage_level"} value={form.usage_level} onChange={e => setForm({...form, usage_level: e.target.value})} className="w-full px-3 py-2 border rounded-lg">
                <option>Light</option><option>Moderate</option><option>Heavy</option><option>Very Heavy</option>
              </select></div>
          </div>
          <button type="submit" disabled={loading} className="px-6 py-3 bg-gradient-to-r from-amber-500 to-amber-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50">{loading ? 'Valuating...' : 'Get Valuation'}</button>
        </form>
      </div>
      <AIResponseDisplay response={result?.analysis} loading={loading} type="equipment-valuation" />
    </div></NativeAIControls>
  );
}
