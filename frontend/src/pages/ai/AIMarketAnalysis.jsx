import NativeAIControls from "../../components/NativeAIControls";
import useNativeAIRequest from "../../components/useNativeAIRequest";
import React, { useState } from 'react';
import api from '../../api';
import toast from 'react-hot-toast';
import AIResponseDisplay from '../../components/AIResponseDisplay';
import { FiBarChart2 } from 'react-icons/fi';

export default function AIMarketAnalysis() {
  const nativeAIRequest = useNativeAIRequest();

  const [form, setForm] = useState({ category: '', region: '', analysis_type: 'Comprehensive' });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true);
    try { const { data } = await nativeAIRequest.run((signal) => api.post('/ai/market-analysis', form, { signal })); setResult(data); }
    catch (err) { toast.error(err.response?.data?.error || 'Failed'); } finally { setLoading(false); }
  };

  return (
    <NativeAIControls busy={nativeAIRequest.busy} onCancel={nativeAIRequest.cancel} context="Equipment Rental Platform"><div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-xl flex items-center justify-center"><FiBarChart2 className="text-white" size={24} /></div>
        <div><h1 className="text-2xl font-bold">AI Market Analysis</h1><p className="text-gray-500">Comprehensive equipment rental market insights</p></div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div><label className="block text-sm font-medium mb-1">Category</label>
              <select data-ai-field="category" value={form.category} onChange={e => setForm({...form, category: e.target.value})} className="w-full px-3 py-2 border rounded-lg">
                <option value="">All Categories</option><option>Construction</option><option>Landscaping</option><option>Industrial</option><option>Events</option><option>Technology</option><option>Transportation</option>
              </select></div>
            <div><label className="block text-sm font-medium mb-1">Region</label><input data-ai-field="region" value={form.region} onChange={e => setForm({...form, region: e.target.value})} className="w-full px-3 py-2 border rounded-lg" placeholder="e.g., US Northeast" /></div>
            <div><label className="block text-sm font-medium mb-1">Analysis Type</label>
              <select data-ai-field="analysis_type" value={form.analysis_type} onChange={e => setForm({...form, analysis_type: e.target.value})} className="w-full px-3 py-2 border rounded-lg">
                <option>Comprehensive</option><option>Competitive</option><option>Growth Opportunities</option><option>Pricing Trends</option>
              </select></div>
          </div>
          <button type="submit" disabled={loading} className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-cyan-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50">{loading ? 'Analyzing...' : 'Analyze Market'}</button>
        </form>
      </div>
      <AIResponseDisplay response={result?.analysis} loading={loading} type="market-analysis" />
    </div></NativeAIControls>
  );
}
