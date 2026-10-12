import NativeAIControls from "../../components/NativeAIControls.jsx";
import React, { useState } from 'react';
import api from '../../api';
import toast from 'react-hot-toast';
import AIResponseDisplay from '../../components/AIResponseDisplay';
import { FiMap, FiPlus, FiX } from 'react-icons/fi';

export default function AIRoutePlanner() {
  const [deliveries, setDeliveries] = useState([{ equipment: '', destination: '', priority: 'normal' }]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const addDelivery = () => setDeliveries([...deliveries, { equipment: '', destination: '', priority: 'normal' }]);
  const removeDelivery = (i) => setDeliveries(deliveries.filter((_, idx) => idx !== i));
  const updateDelivery = (i, field, val) => { const d = [...deliveries]; d[i][field] = val; setDeliveries(d); };

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true);
    try { const { data } = await api.post('/ai/route-planner', { deliveries }); setResult(data); }
    catch (err) { toast.error(err.response?.data?.error || 'Failed'); } finally { setLoading(false); }
  };

  return (
    <NativeAIControls busy={loading} context="EquipmentRentalPlatform"><div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 bg-gradient-to-br from-lime-500 to-lime-600 rounded-xl flex items-center justify-center"><FiMap className="text-white" size={24} /></div>
        <div><h1 className="text-2xl font-bold">AI Route Planner</h1><p className="text-gray-500">Plan optimal delivery routes</p></div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          {deliveries.map((d, i) => (
            <div key={i} className="flex gap-3 items-end bg-gray-50 p-3 rounded-lg">
              <div className="flex-1"><label className="block text-xs font-medium mb-1">Equipment</label><input data-ai-field={"equipment"} value={d.equipment} onChange={e => updateDelivery(i, 'equipment', e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" required placeholder="Equipment name" /></div>
              <div className="flex-1"><label className="block text-xs font-medium mb-1">Destination</label><input data-ai-field={"destination"} value={d.destination} onChange={e => updateDelivery(i, 'destination', e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" required placeholder="Delivery address" /></div>
              <div className="w-32"><label className="block text-xs font-medium mb-1">Priority</label>
                <select data-ai-field={"priority"} value={d.priority} onChange={e => updateDelivery(i, 'priority', e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm">
                  <option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option>
                </select></div>
              {deliveries.length > 1 && <button type="button" onClick={() => removeDelivery(i)} className="p-2 text-red-400 hover:text-red-600"><FiX size={18} /></button>}
            </div>
          ))}
          <button type="button" onClick={addDelivery} className="flex items-center gap-2 text-indigo-600 text-sm hover:underline"><FiPlus size={16} /> Add Delivery</button>
          <button type="submit" disabled={loading} className="px-6 py-3 bg-gradient-to-r from-lime-500 to-lime-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50">{loading ? 'Planning...' : 'Plan Route'}</button>
        </form>
      </div>
      <AIResponseDisplay response={result?.analysis} loading={loading} type="route-planner" />
    </div></NativeAIControls>
  );
}
