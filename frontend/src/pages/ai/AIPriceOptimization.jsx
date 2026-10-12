import NativeAIControls from "../../components/NativeAIControls.jsx";
import React, { useState } from 'react';
import api from '../../api';
import toast from 'react-hot-toast';
import AIResponseDisplay from '../../components/AIResponseDisplay';
import { FiDollarSign } from 'react-icons/fi';

export default function AIPriceOptimization() {
  const [form, setForm] = useState({ equipment_name: '', category: 'Construction', condition: 8, location: '', current_rate: '' });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/ai/price-optimization', form);
      setResult(data);
    } catch (err) { toast.error(err.response?.data?.error || 'AI analysis failed'); }
    finally { setLoading(false); }
  };

  return (
    <NativeAIControls busy={loading} context="EquipmentRentalPlatform"><div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center">
          <FiDollarSign className="text-white" size={24} />
        </div>
        <div>
          <h1 className="text-2xl font-bold">AI Price Optimization</h1>
          <p className="text-gray-500">Get AI-powered pricing recommendations</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Equipment Name</label>
              <input data-ai-field={"equipment_name"} value={form.equipment_name} onChange={e => setForm({...form, equipment_name: e.target.value})} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-400 focus:outline-none" required placeholder="e.g., CAT 320 Excavator" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <select data-ai-field={"category"} value={form.category} onChange={e => setForm({...form, category: e.target.value})} className="w-full px-3 py-2 border border-gray-200 rounded-lg">
                <option>Construction</option><option>Landscaping</option><option>Industrial</option><option>Events</option><option>Technology</option><option>Transportation</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Condition (1-10)</label>
              <input data-ai-field={"condition"} type="number" min="1" max="10" value={form.condition} onChange={e => setForm({...form, condition: e.target.value})} className="w-full px-3 py-2 border border-gray-200 rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
              <input data-ai-field={"location"} value={form.location} onChange={e => setForm({...form, location: e.target.value})} className="w-full px-3 py-2 border border-gray-200 rounded-lg" required placeholder="e.g., New York, NY" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Current Daily Rate ($)</label>
              <input data-ai-field={"current_rate"} type="number" value={form.current_rate} onChange={e => setForm({...form, current_rate: e.target.value})} className="w-full px-3 py-2 border border-gray-200 rounded-lg" required placeholder="e.g., 450" />
            </div>
          </div>
          <button type="submit" disabled={loading} className="px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50">
            {loading ? 'Analyzing...' : 'Optimize Pricing'}
          </button>
        </form>
      </div>

      <AIResponseDisplay response={result?.analysis} loading={loading} type="price-optimization" />
    </div></NativeAIControls>
  );
}
