import NativeAIControls from "../../components/NativeAIControls.jsx";
import React, { useState } from 'react';
import api from '../../api';
import toast from 'react-hot-toast';
import AIResponseDisplay from '../../components/AIResponseDisplay';
import { FiShield } from 'react-icons/fi';

export default function AIFraudDetection() {
  const [form, setForm] = useState({ renter_name: '', rental_amount: '', equipment_value: '', rental_duration: '', location: '', payment_method: 'Credit Card' });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true);
    try { const { data } = await api.post('/ai/fraud-detection', form); setResult(data); }
    catch (err) { toast.error(err.response?.data?.error || 'Failed'); } finally { setLoading(false); }
  };

  return (
    <NativeAIControls busy={loading} context="EquipmentRentalPlatform"><div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center"><FiShield className="text-white" size={24} /></div>
        <div><h1 className="text-2xl font-bold">AI Fraud Detection</h1><p className="text-gray-500">Detect suspicious rental transactions</p></div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium mb-1">Renter Name</label><input data-ai-field={"renter_name"} value={form.renter_name} onChange={e => setForm({...form, renter_name: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
            <div><label className="block text-sm font-medium mb-1">Rental Amount ($)</label><input data-ai-field={"rental_amount"} type="number" value={form.rental_amount} onChange={e => setForm({...form, rental_amount: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
            <div><label className="block text-sm font-medium mb-1">Equipment Value ($)</label><input data-ai-field={"equipment_value"} type="number" value={form.equipment_value} onChange={e => setForm({...form, equipment_value: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
            <div><label className="block text-sm font-medium mb-1">Duration (days)</label><input data-ai-field={"rental_duration"} type="number" value={form.rental_duration} onChange={e => setForm({...form, rental_duration: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
            <div><label className="block text-sm font-medium mb-1">Location</label><input data-ai-field={"location"} value={form.location} onChange={e => setForm({...form, location: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
            <div><label className="block text-sm font-medium mb-1">Payment Method</label>
              <select data-ai-field={"payment_method"} value={form.payment_method} onChange={e => setForm({...form, payment_method: e.target.value})} className="w-full px-3 py-2 border rounded-lg">
                <option>Credit Card</option><option>Debit Card</option><option>Wire Transfer</option><option>Cash</option><option>Cryptocurrency</option>
              </select></div>
          </div>
          <button type="submit" disabled={loading} className="px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50">{loading ? 'Analyzing...' : 'Detect Fraud'}</button>
        </form>
      </div>
      <AIResponseDisplay response={result?.analysis} loading={loading} type="fraud-detection" />
    </div></NativeAIControls>
  );
}
