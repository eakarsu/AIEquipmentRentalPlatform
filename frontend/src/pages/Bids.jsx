import React, { useEffect, useState } from 'react';
import api from '../api';
import { recordRows } from '../recordPayload';
import toast from 'react-hot-toast';
import { FiTrendingUp } from 'react-icons/fi';

export default function Bids() {
  const [equipmentId, setEquipmentId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [amount, setAmount] = useState('');
  const [bids, setBids] = useState([]);
  const [reserve, setReserve] = useState(null);

  useEffect(() => { load(); }, []);

  const load = async () => {
    try {
      const r = await api.get('/bids', { params: equipmentId ? { equipment_id: equipmentId } : {} });
      setBids(recordRows(r.data));
    } catch {}
  };

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/bids', { equipment_id: Number(equipmentId), start_date: startDate, end_date: endDate, bid_amount: Number(amount) });
      toast.success('Bid submitted');
      setAmount('');
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const accept = async (id) => {
    try { await api.post(`/bids/${id}/accept`); toast.success('Bid accepted'); load(); }
    catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const getReserve = async () => {
    if (!equipmentId) return;
    try {
      const r = await api.get(`/bids/${equipmentId}/reserve-price`);
      setReserve(r.data);
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <FiTrendingUp size={28} className="text-amber-600" />
        <div>
          <h1 className="text-2xl font-bold">Bids / Auctions</h1>
          <p className="text-gray-500">Submit bids on high-demand equipment; owners accept the winner.</p>
        </div>
      </div>

      <form onSubmit={submit} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 grid grid-cols-1 md:grid-cols-5 gap-3">
        <input value={equipmentId} onChange={e => setEquipmentId(e.target.value)} placeholder="Equipment ID" className="border rounded px-2 py-1.5" />
        <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="border rounded px-2 py-1.5" />
        <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="border rounded px-2 py-1.5" />
        <input value={amount} onChange={e => setAmount(e.target.value)} placeholder="Bid amount" className="border rounded px-2 py-1.5" />
        <div className="flex gap-2">
          <button type="submit" className="px-3 py-1.5 bg-amber-600 text-white rounded">Bid</button>
          <button type="button" onClick={load} className="px-3 py-1.5 border rounded">Load</button>
          <button type="button" onClick={getReserve} className="px-3 py-1.5 border rounded">AI reserve</button>
        </div>
      </form>

      {reserve && (
        <div className="bg-amber-50 p-3 rounded border border-amber-200 text-sm">
          AI reserve daily: <strong>${reserve.reserve_daily_usd}</strong> — {reserve.rationale}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {bids.map(b => (
          <div key={b.id} className="bg-white p-3 rounded-xl border border-gray-100 flex items-center justify-between">
            <div>
              <p><strong>{b.bidder_name}</strong> bid <strong>${b.bid_amount}</strong></p>
              <p className="text-xs text-gray-500">{b.start_date?.slice(0,10)} → {b.end_date?.slice(0,10)} • {b.status}</p>
            </div>
            {b.status === 'open' && (
              <button onClick={() => accept(b.id)} className="px-3 py-1.5 bg-emerald-600 text-white rounded text-sm">Accept</button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
