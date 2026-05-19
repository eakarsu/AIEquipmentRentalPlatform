import React, { useEffect, useState } from 'react';
import api from '../api';
import toast from 'react-hot-toast';
import { FiUserCheck } from 'react-icons/fi';

export default function Identity() {
  const [me, setMe] = useState(null);

  const load = async () => {
    try { const r = await api.get('/identity/me'); setMe(r.data); } catch {}
  };
  useEffect(() => { load(); }, []);

  const start = async () => {
    try {
      const r = await api.post('/identity/start');
      window.open(r.data.verification_url, '_blank');
      toast.success('Verification started — complete the flow then return.');
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center gap-3">
        <FiUserCheck size={28} className="text-emerald-600" />
        <div>
          <h1 className="text-2xl font-bold">Identity Verification</h1>
          <p className="text-gray-500">Required for high-value rentals (&gt;$200/day).</p>
        </div>
      </div>
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
        <p>Status: <strong>{me?.status || 'not_started'}</strong></p>
        {me?.verified_at && <p className="text-xs text-gray-500">Verified at {me.verified_at}</p>}
        <button onClick={start} className="mt-3 px-4 py-2 bg-emerald-600 text-white rounded">
          {me?.status === 'verified' ? 'Re-verify' : 'Start verification'}
        </button>
      </div>
    </div>
  );
}
