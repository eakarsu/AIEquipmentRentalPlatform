import NativeAIControls from '../../components/NativeAIControls.jsx';
import React, { useState } from 'react';
import api from '../../api';
import toast from 'react-hot-toast';
import AIResponseDisplay from '../../components/AIResponseDisplay';
import { FiPackage } from 'react-icons/fi';

export default function AIInventoryOptimizer() {
  const [focus, setFocus] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setLoading(true);
    try { const { data } = await api.post('/ai/inventory-optimizer', { focus }); setResult(data); }
    catch (err) { toast.error(err.response?.data?.error || 'Failed'); } finally { setLoading(false); }
  };

  return (
    <NativeAIControls busy={loading} context="Equipment Rental Platform"><div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 bg-gradient-to-br from-violet-500 to-violet-600 rounded-xl flex items-center justify-center"><FiPackage className="text-white" size={24} /></div>
        <div><h1 className="text-2xl font-bold">AI Inventory Optimizer</h1><p className="text-gray-500">Optimize equipment inventory levels</p></div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <p className="text-gray-600 mb-4">This tool analyzes your current inventory data and rental history to provide optimization recommendations.</p>
        <label className="block text-sm font-medium mb-1" htmlFor="inventory-focus">Analysis focus (optional)</label>
        <textarea
          id="inventory-focus"
          data-ai-field="focus"
          value={focus}
          onChange={(event) => setFocus(event.target.value)}
          rows={3}
          className="w-full px-3 py-2 mb-4 border rounded-lg"
          placeholder="Prioritize utilization, idle equipment, acquisition needs, and revenue opportunities."
        />
        <button onClick={handleSubmit} disabled={loading} className="px-6 py-3 bg-gradient-to-r from-violet-500 to-violet-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50">{loading ? 'Optimizing...' : 'Optimize Inventory'}</button>
      </div>
      <AIResponseDisplay response={result?.analysis} loading={loading} type="inventory-optimizer" />
    </div></NativeAIControls>
  );
}
