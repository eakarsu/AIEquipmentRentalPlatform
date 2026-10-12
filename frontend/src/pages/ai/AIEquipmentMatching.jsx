import NativeAIControls from "../../components/NativeAIControls.jsx";
import React, { useState } from 'react';
import api from '../../api';
import toast from 'react-hot-toast';
import AIResponseDisplay from '../../components/AIResponseDisplay';
import { FiTarget } from 'react-icons/fi';

export default function AIEquipmentMatching() {
  const [form, setForm] = useState({ project_description: '', budget: '', duration: '', location: '' });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try { const { data } = await api.post('/ai/equipment-matching', form); setResult(data); }
    catch (err) { toast.error(err.response?.data?.error || 'AI analysis failed'); }
    finally { setLoading(false); }
  };

  return (
    <NativeAIControls busy={loading} context="EquipmentRentalPlatform"><div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
          <FiTarget className="text-white" size={24} />
        </div>
        <div><h1 className="text-2xl font-bold">AI Equipment Matching</h1><p className="text-gray-500">Find the perfect equipment for your project</p></div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Project Description</label>
            <textarea data-ai-field={"project_description"} value={form.project_description} onChange={e => setForm({...form, project_description: e.target.value})} rows={3} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-400 focus:outline-none" required placeholder="Describe your project..." />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div><label className="block text-sm font-medium mb-1">Budget ($)</label><input data-ai-field={"budget"} type="number" value={form.budget} onChange={e => setForm({...form, budget: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
            <div><label className="block text-sm font-medium mb-1">Duration (days)</label><input data-ai-field={"duration"} type="number" value={form.duration} onChange={e => setForm({...form, duration: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
            <div><label className="block text-sm font-medium mb-1">Location</label><input data-ai-field={"location"} value={form.location} onChange={e => setForm({...form, location: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
          </div>
          <button type="submit" disabled={loading} className="px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50">{loading ? 'Matching...' : 'Find Equipment'}</button>
        </form>
      </div>
      <AIResponseDisplay response={result?.analysis} loading={loading} type="equipment-matching" />
    </div></NativeAIControls>
  );
}
