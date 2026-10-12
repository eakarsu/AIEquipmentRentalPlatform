import NativeAIControls from "../../components/NativeAIControls.jsx";
import React, { useState } from 'react';
import api from '../../api';
import toast from 'react-hot-toast';
import AIResponseDisplay from '../../components/AIResponseDisplay';
import { FiUmbrella } from 'react-icons/fi';

export default function AIInsuranceAdvisor() {
  const [form, setForm] = useState({ equipment_name: '', equipment_value: '', rental_duration: '', usage_type: 'Commercial' });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true);
    try { const { data } = await api.post('/ai/insurance-advisor', form); setResult(data); }
    catch (err) { toast.error(err.response?.data?.error || 'Failed'); } finally { setLoading(false); }
  };

  return (
    <NativeAIControls busy={loading} context="EquipmentRentalPlatform"><div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 bg-gradient-to-br from-fuchsia-500 to-fuchsia-600 rounded-xl flex items-center justify-center"><FiUmbrella className="text-white" size={24} /></div>
        <div><h1 className="text-2xl font-bold">AI Insurance Advisor</h1><p className="text-gray-500">AI insurance recommendations for rentals</p></div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium mb-1">Equipment Name</label><input data-ai-field={"equipment_name"} value={form.equipment_name} onChange={e => setForm({...form, equipment_name: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
            <div><label className="block text-sm font-medium mb-1">Equipment Value ($)</label><input data-ai-field={"equipment_value"} type="number" value={form.equipment_value} onChange={e => setForm({...form, equipment_value: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
            <div><label className="block text-sm font-medium mb-1">Rental Duration (days)</label><input data-ai-field={"rental_duration"} type="number" value={form.rental_duration} onChange={e => setForm({...form, rental_duration: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
            <div><label className="block text-sm font-medium mb-1">Usage Type</label>
              <select data-ai-field={"usage_type"} value={form.usage_type} onChange={e => setForm({...form, usage_type: e.target.value})} className="w-full px-3 py-2 border rounded-lg">
                <option>Commercial</option><option>Residential</option><option>Industrial</option><option>Event</option><option>Government</option>
              </select></div>
          </div>
          <button type="submit" disabled={loading} className="px-6 py-3 bg-gradient-to-r from-fuchsia-500 to-fuchsia-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50">{loading ? 'Advising...' : 'Get Insurance Advice'}</button>
        </form>
      </div>
      <AIResponseDisplay response={result?.analysis} loading={loading} type="insurance-advisor" />
    </div></NativeAIControls>
  );
}
