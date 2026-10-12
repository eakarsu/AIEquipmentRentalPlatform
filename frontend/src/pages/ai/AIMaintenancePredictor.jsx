import NativeAIControls from "../../components/NativeAIControls.jsx";
import React, { useState } from 'react';
import api from '../../api';
import toast from 'react-hot-toast';
import AIResponseDisplay from '../../components/AIResponseDisplay';
import { FiTool } from 'react-icons/fi';

export default function AIMaintenancePredictor() {
  const [form, setForm] = useState({ equipment_name: '', category: 'Construction', age_months: '', usage_hours: '', last_maintenance: '', condition_rating: 7 });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true);
    try { const { data } = await api.post('/ai/maintenance-predictor', form); setResult(data); }
    catch (err) { toast.error(err.response?.data?.error || 'Failed'); } finally { setLoading(false); }
  };

  return (
    <NativeAIControls busy={loading} context="EquipmentRentalPlatform"><div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center"><FiTool className="text-white" size={24} /></div>
        <div><h1 className="text-2xl font-bold">AI Maintenance Predictor</h1><p className="text-gray-500">Predict maintenance needs and prevent breakdowns</p></div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium mb-1">Equipment Name</label><input data-ai-field={"equipment_name"} value={form.equipment_name} onChange={e => setForm({...form, equipment_name: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
            <div><label className="block text-sm font-medium mb-1">Category</label>
              <select data-ai-field={"category"} value={form.category} onChange={e => setForm({...form, category: e.target.value})} className="w-full px-3 py-2 border rounded-lg">
                <option>Construction</option><option>Landscaping</option><option>Industrial</option><option>Events</option><option>Technology</option><option>Transportation</option>
              </select></div>
            <div><label className="block text-sm font-medium mb-1">Age (months)</label><input data-ai-field={"age_months"} type="number" value={form.age_months} onChange={e => setForm({...form, age_months: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
            <div><label className="block text-sm font-medium mb-1">Usage Hours</label><input data-ai-field={"usage_hours"} type="number" value={form.usage_hours} onChange={e => setForm({...form, usage_hours: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
            <div><label className="block text-sm font-medium mb-1">Last Maintenance</label><input data-ai-field={"last_maintenance"} type="date" value={form.last_maintenance} onChange={e => setForm({...form, last_maintenance: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
            <div><label className="block text-sm font-medium mb-1">Condition (1-10)</label><input data-ai-field={"condition_rating"} type="number" min="1" max="10" value={form.condition_rating} onChange={e => setForm({...form, condition_rating: e.target.value})} className="w-full px-3 py-2 border rounded-lg" /></div>
          </div>
          <button type="submit" disabled={loading} className="px-6 py-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50">{loading ? 'Predicting...' : 'Predict Maintenance'}</button>
        </form>
      </div>
      <AIResponseDisplay response={result?.analysis} loading={loading} type="maintenance-predictor" />
    </div></NativeAIControls>
  );
}
