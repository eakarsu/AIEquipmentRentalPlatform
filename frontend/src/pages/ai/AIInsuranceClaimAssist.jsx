import NativeAIControls from "../../components/NativeAIControls.jsx";
import React, { useState } from 'react';
import api from '../../api';
import toast from 'react-hot-toast';
import AIResponseDisplay from '../../components/AIResponseDisplay';
import { FiFileText } from 'react-icons/fi';

export default function AIInsuranceClaimAssist() {
  const [form, setForm] = useState({ damage_report_id: '' });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      if (!form.damage_report_id) { toast.error('damage_report_id is required'); setLoading(false); return; }
      const { data } = await api.post('/ai/insurance-claim-assist', { damage_report_id: parseInt(form.damage_report_id, 10) });
      setResult(data);
    } catch (err) {
      const status = err.response?.status;
      if (status === 503) toast.error('AI service unavailable (OPENROUTER_API_KEY not configured)');
      else toast.error(err.response?.data?.error || 'Failed');
    } finally { setLoading(false); }
  };

  return (
    <NativeAIControls busy={loading} context="EquipmentRentalPlatform"><div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 bg-gradient-to-br from-fuchsia-500 to-fuchsia-600 rounded-xl flex items-center justify-center"><FiFileText className="text-white" size={24} /></div>
        <div><h1 className="text-2xl font-bold">AI Insurance Claim Assist</h1><p className="text-gray-500">Generate a structured insurance claim narrative from a damage report</p></div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Damage Report ID</label>
            <input data-ai-field={"damage_report_id"} value={form.damage_report_id} onChange={e => setForm({ ...form, damage_report_id: e.target.value })} className="w-full px-3 py-2 border rounded-lg" placeholder="e.g. 12" required />
          </div>
          <button type="submit" disabled={loading} className="px-6 py-3 bg-gradient-to-r from-fuchsia-500 to-fuchsia-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50">{loading ? 'Drafting...' : 'Draft Claim'}</button>
        </form>
      </div>
      <AIResponseDisplay response={result?.claim} loading={loading} type="insurance-claim-assist" />
    </div></NativeAIControls>
  );
}
