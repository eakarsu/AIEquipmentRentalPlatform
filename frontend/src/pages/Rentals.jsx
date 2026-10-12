import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { recordRows } from '../recordPayload';
import toast from 'react-hot-toast';
import { FiFileText, FiSearch, FiCalendar, FiDollarSign } from 'react-icons/fi';
import RecordDialog from '../components/RecordDialog';

export default function Rentals() {
  const [rentals, setRentals] = useState([]);
  const [detail, setDetail] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const navigate = useNavigate();

  useEffect(() => { loadRentals(); }, []);

  const loadRentals = async () => {
    try { const { data } = await api.get('/rentals', { params: { limit: 100 } }); setRentals(recordRows(data)); }
    catch { toast.error('Failed to load rentals'); }
  };

  const filtered = rentals.filter(r => {
    if (statusFilter !== 'All' && r.status !== statusFilter) return false;
    if (search && !r.equipment_name?.toLowerCase().includes(search.toLowerCase()) && !r.renter_name?.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const statusColor = (s) => {
    const c = { active: 'bg-blue-100 text-blue-700', completed: 'bg-emerald-100 text-emerald-700', pending: 'bg-amber-100 text-amber-700', cancelled: 'bg-red-100 text-red-700' };
    return c[s] || 'bg-gray-100 text-gray-700';
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Rentals</h1>
          <p className="text-gray-500 mt-1">{filtered.length} rental records</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 mb-6">
        <div className="relative flex-1 min-w-[200px]">
          <FiSearch className="absolute left-3 top-3 text-gray-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search rentals..." className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white" />
        </div>
        <div className="flex gap-2">
          {['All', 'pending', 'active', 'completed', 'cancelled'].map(s => (
            <button key={s} onClick={() => setStatusFilter(s)} className={`px-4 py-2 rounded-xl text-sm font-medium transition-all capitalize ${statusFilter === s ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'}`}>{s}</button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Equipment</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Renter</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Period</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Cost</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {filtered.map((r) => (
              <tr key={r.id} onClick={() => setDetail(r)} className="hover:bg-gray-50 cursor-pointer transition-colors">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center">
                      <FiFileText className="text-indigo-600" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">{r.equipment_name}</p>
                      <p className="text-xs text-gray-500">{r.category}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-gray-600">{r.renter_name}</td>
                <td className="px-6 py-4 text-sm text-gray-600">
                  <div className="flex items-center gap-1"><FiCalendar size={14} />{new Date(r.start_date).toLocaleDateString()} - {new Date(r.end_date).toLocaleDateString()}</div>
                </td>
                <td className="px-6 py-4 text-sm font-medium">${parseFloat(r.total_cost).toLocaleString()}</td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${statusColor(r.status)}`}>{r.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <div className="p-12 text-center text-gray-400">No rentals found</div>}
      </div>

      {detail && (
        <RecordDialog
          item={detail}
          title="Rental details"
          onClose={() => setDetail(null)}
          onEdit={(row) => navigate(`/rentals/${row.id}`)}
          onDelete={async (row) => {
            try { await api.delete(`/rentals/${row.id}`); toast.success('Rental deleted'); loadRentals(); }
            catch { toast.error('Failed to delete rental'); }
            setDetail(null);
          }}
        />
      )}
    </div>
  );
}
