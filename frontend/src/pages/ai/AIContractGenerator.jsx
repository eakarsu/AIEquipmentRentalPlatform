import NativeAIControls from "../../components/NativeAIControls.jsx";
import React, { useState } from 'react';
import api from '../../api';
import toast from 'react-hot-toast';
import AIResponseDisplay from '../../components/AIResponseDisplay';
import { FiFile } from 'react-icons/fi';

export default function AIContractGenerator() {
  const [form, setForm] = useState({ equipment_name: '', renter_name: '', owner_name: '', daily_rate: '', start_date: '', end_date: '', terms: '' });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true);
    try { const { data } = await api.post('/ai/contract-generator', form); setResult(data); }
    catch (err) { toast.error(err.response?.data?.error || 'Failed'); } finally { setLoading(false); }
  };

  return (
    <NativeAIControls busy={loading} context="EquipmentRentalPlatform"><div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 bg-gradient-to-br from-teal-500 to-teal-600 rounded-xl flex items-center justify-center"><FiFile className="text-white" size={24} /></div>
        <div><h1 className="text-2xl font-bold">AI Contract Generator</h1><p className="text-gray-500">Generate professional rental contracts</p></div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium mb-1">Equipment Name</label><input data-ai-field={"equipment_name"} value={form.equipment_name} onChange={e => setForm({...form, equipment_name: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
            <div><label className="block text-sm font-medium mb-1">Daily Rate ($)</label><input data-ai-field={"daily_rate"} type="number" value={form.daily_rate} onChange={e => setForm({...form, daily_rate: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
            <div><label className="block text-sm font-medium mb-1">Renter Name</label><input data-ai-field={"renter_name"} value={form.renter_name} onChange={e => setForm({...form, renter_name: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
            <div><label className="block text-sm font-medium mb-1">Owner Name</label><input data-ai-field={"owner_name"} value={form.owner_name} onChange={e => setForm({...form, owner_name: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
            <div><label className="block text-sm font-medium mb-1">Start Date</label><input data-ai-field={"start_date"} type="date" value={form.start_date} onChange={e => setForm({...form, start_date: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
            <div><label className="block text-sm font-medium mb-1">End Date</label><input data-ai-field={"end_date"} type="date" value={form.end_date} onChange={e => setForm({...form, end_date: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
          </div>
          <div><label className="block text-sm font-medium mb-1">Special Terms</label><textarea data-ai-field={"terms"} value={form.terms} onChange={e => setForm({...form, terms: e.target.value})} rows={2} className="w-full px-3 py-2 border rounded-lg" placeholder="Any special conditions..." /></div>
          <button type="submit" disabled={loading} className="px-6 py-3 bg-gradient-to-r from-teal-500 to-teal-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50">{loading ? 'Generating...' : 'Generate Contract'}</button>
        </form>
      </div>
      <AIResponseDisplay response={result?.analysis} loading={loading} type="contract-generator" />
    </div></NativeAIControls>
  );
}
