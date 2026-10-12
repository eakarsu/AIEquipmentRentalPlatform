import NativeAIControls from "../../components/NativeAIControls.jsx";
import React, { useState } from 'react';
import api from '../../api';
import toast from 'react-hot-toast';
import AIResponseDisplay from '../../components/AIResponseDisplay';
import { FiEdit } from 'react-icons/fi';

export default function AIDescriptionGenerator() {
  const [form, setForm] = useState({ equipment_name: '', category: 'Construction', features: '', condition: 8 });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true);
    try { const { data } = await api.post('/ai/description-generator', form); setResult(data); }
    catch (err) { toast.error(err.response?.data?.error || 'Failed'); } finally { setLoading(false); }
  };

  return (
    <NativeAIControls busy={loading} context="EquipmentRentalPlatform"><div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 bg-gradient-to-br from-sky-500 to-sky-600 rounded-xl flex items-center justify-center"><FiEdit className="text-white" size={24} /></div>
        <div><h1 className="text-2xl font-bold">AI Description Generator</h1><p className="text-gray-500">Generate compelling equipment listings</p></div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium mb-1">Equipment Name</label><input data-ai-field={"equipment_name"} value={form.equipment_name} onChange={e => setForm({...form, equipment_name: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
            <div><label className="block text-sm font-medium mb-1">Category</label>
              <select data-ai-field={"category"} value={form.category} onChange={e => setForm({...form, category: e.target.value})} className="w-full px-3 py-2 border rounded-lg">
                <option>Construction</option><option>Landscaping</option><option>Industrial</option><option>Events</option><option>Technology</option><option>Transportation</option>
              </select></div>
          </div>
          <div><label className="block text-sm font-medium mb-1">Key Features</label><textarea data-ai-field={"features"} value={form.features} onChange={e => setForm({...form, features: e.target.value})} rows={3} className="w-full px-3 py-2 border rounded-lg" placeholder="List key features of the equipment..." /></div>
          <div><label className="block text-sm font-medium mb-1">Condition (1-10)</label><input data-ai-field={"condition"} type="number" min="1" max="10" value={form.condition} onChange={e => setForm({...form, condition: e.target.value})} className="w-32 px-3 py-2 border rounded-lg" /></div>
          <button type="submit" disabled={loading} className="px-6 py-3 bg-gradient-to-r from-sky-500 to-sky-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50">{loading ? 'Generating...' : 'Generate Description'}</button>
        </form>
      </div>
      <AIResponseDisplay response={result?.analysis} loading={loading} type="description-generator" />
    </div></NativeAIControls>
  );
}
