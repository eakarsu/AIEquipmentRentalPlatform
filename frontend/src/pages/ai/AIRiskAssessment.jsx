import NativeAIControls from "../../components/NativeAIControls.jsx";
import React, { useState } from 'react';
import api from '../../api';
import toast from 'react-hot-toast';
import AIResponseDisplay from '../../components/AIResponseDisplay';
import { FiAlertTriangle } from 'react-icons/fi';

export default function AIRiskAssessment() {
  const [form, setForm] = useState({ equipment_name: '', rental_value: '', renter_history: '', project_type: '', duration: '' });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true);
    try { const { data } = await api.post('/ai/risk-assessment', form); setResult(data); }
    catch (err) { toast.error(err.response?.data?.error || 'Failed'); } finally { setLoading(false); }
  };

  return (
    <NativeAIControls busy={loading} context="EquipmentRentalPlatform"><div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 bg-gradient-to-br from-rose-500 to-rose-600 rounded-xl flex items-center justify-center"><FiAlertTriangle className="text-white" size={24} /></div>
        <div><h1 className="text-2xl font-bold">AI Risk Assessment</h1><p className="text-gray-500">Assess rental transaction risks</p></div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium mb-1">Equipment Name</label><input data-ai-field={"equipment_name"} value={form.equipment_name} onChange={e => setForm({...form, equipment_name: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
            <div><label className="block text-sm font-medium mb-1">Rental Value ($)</label><input data-ai-field={"rental_value"} type="number" value={form.rental_value} onChange={e => setForm({...form, rental_value: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
            <div><label className="block text-sm font-medium mb-1">Renter History</label>
              <select data-ai-field={"renter_history"} value={form.renter_history} onChange={e => setForm({...form, renter_history: e.target.value})} className="w-full px-3 py-2 border rounded-lg">
                <option value="">Select...</option><option>New customer</option><option>1-5 previous rentals</option><option>6-20 previous rentals</option><option>20+ previous rentals</option>
              </select></div>
            <div><label className="block text-sm font-medium mb-1">Project Type</label><input data-ai-field={"project_type"} value={form.project_type} onChange={e => setForm({...form, project_type: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required placeholder="e.g., Residential construction" /></div>
            <div><label className="block text-sm font-medium mb-1">Duration (days)</label><input data-ai-field={"duration"} type="number" value={form.duration} onChange={e => setForm({...form, duration: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required /></div>
          </div>
          <button type="submit" disabled={loading} className="px-6 py-3 bg-gradient-to-r from-rose-500 to-rose-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50">{loading ? 'Assessing...' : 'Assess Risk'}</button>
        </form>
      </div>
      <AIResponseDisplay response={result?.analysis} loading={loading} type="risk-assessment" />
    </div></NativeAIControls>
  );
}
