import React, { useState } from 'react';
import api from '../api';
import { recordRows } from '../recordPayload';
import toast from 'react-hot-toast';
import { FiMapPin } from 'react-icons/fi';

export default function NearbyEquipment() {
  const [lat, setLat] = useState('40.7128');
  const [lng, setLng] = useState('-74.0060');
  const [radius, setRadius] = useState('50');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const search = async (e) => {
    e?.preventDefault?.();
    setLoading(true);
    try {
      const r = await api.get('/equipment/nearby', { params: { lat, lng, radius_km: radius } });
      setItems(recordRows(r.data));
      if (r.data?.message) toast(r.data.message);
      else toast.success(`Found ${r.data?.count ?? 0} items within ${radius} km`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Search failed');
    } finally { setLoading(false); }
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) return toast.error('Geolocation unavailable');
    navigator.geolocation.getCurrentPosition(
      (p) => { setLat(String(p.coords.latitude)); setLng(String(p.coords.longitude)); },
      () => toast.error('Could not get location')
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <FiMapPin size={28} className="text-indigo-600" />
        <div>
          <h1 className="text-2xl font-bold">Nearby Equipment</h1>
          <p className="text-gray-500">Find available equipment by geo-radius.</p>
        </div>
      </div>

      <form onSubmit={search} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 grid grid-cols-1 md:grid-cols-4 gap-3">
        <label className="flex flex-col text-sm">Latitude
          <input value={lat} onChange={e => setLat(e.target.value)} className="mt-1 border rounded px-2 py-1.5" />
        </label>
        <label className="flex flex-col text-sm">Longitude
          <input value={lng} onChange={e => setLng(e.target.value)} className="mt-1 border rounded px-2 py-1.5" />
        </label>
        <label className="flex flex-col text-sm">Radius (km)
          <input value={radius} onChange={e => setRadius(e.target.value)} className="mt-1 border rounded px-2 py-1.5" />
        </label>
        <div className="flex gap-2 items-end">
          <button type="button" onClick={useMyLocation} className="px-3 py-1.5 border rounded">Use my location</button>
          <button type="submit" className="px-3 py-1.5 bg-indigo-600 text-white rounded" disabled={loading}>{loading ? '...' : 'Search'}</button>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.length === 0 && <p className="text-gray-500">No nearby equipment yet. Add latitude/longitude to your equipment to see it here.</p>}
        {items.map((e) => (
          <div key={e.id} className="bg-white p-4 rounded-xl border border-gray-100">
            <h3 className="font-bold">{e.name}</h3>
            <p className="text-sm text-gray-500">{e.category} • ${e.daily_rate}/day</p>
            <p className="text-xs text-gray-400">Owner: {e.owner_name}</p>
            <p className="text-xs mt-2 text-indigo-600 font-medium">{e.distance_km?.toFixed(2)} km away</p>
          </div>
        ))}
      </div>
    </div>
  );
}
