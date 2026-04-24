import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiEdit, FiTrash2, FiCalendar, FiUser, FiDollarSign } from 'react-icons/fi';

export default function RentalDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [rental, setRental] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ status: '', notes: '' });

  useEffect(() => { loadRental(); }, [id]);

  const loadRental = async () => {
    try {
      const { data } = await api.get(`/rentals/${id}`);
      setRental(data);
      setForm({ status: data.status, notes: data.notes });
    } catch { toast.error('Rental not found'); navigate('/rentals'); }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/rentals/${id}`, form);
      toast.success('Rental updated!');
      setEditing(false);
      loadRental();
    } catch { toast.error('Update failed'); }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this rental?')) return;
    try { await api.delete(`/rentals/${id}`); toast.success('Rental deleted'); navigate('/rentals'); }
    catch { toast.error('Delete failed'); }
  };

  if (!rental) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" /></div>;

  const statusColor = (s) => {
    const c = { active: 'bg-blue-100 text-blue-700', completed: 'bg-emerald-100 text-emerald-700', pending: 'bg-amber-100 text-amber-700', cancelled: 'bg-red-100 text-red-700' };
    return c[s] || 'bg-gray-100 text-gray-700';
  };

  return (
    <div>
      <button onClick={() => navigate('/rentals')} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 mb-6"><FiArrowLeft /> Back to Rentals</button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold">Rental #{rental.id}</h1>
              <p className="text-gray-500">{rental.equipment_name}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setEditing(!editing)} className="p-2 hover:bg-indigo-50 text-indigo-600 rounded-lg"><FiEdit size={18} /></button>
              <button onClick={handleDelete} className="p-2 hover:bg-red-50 text-red-600 rounded-lg"><FiTrash2 size={18} /></button>
            </div>
          </div>

          {editing ? (
            <form onSubmit={handleUpdate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Status</label>
                <select value={form.status} onChange={e => setForm({...form, status: e.target.value})} className="w-full px-3 py-2 border rounded-lg">
                  <option value="pending">Pending</option>
                  <option value="active">Active</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Notes</label>
                <textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} rows={4} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div className="flex gap-3">
                <button type="submit" className="px-6 py-2 bg-indigo-600 text-white rounded-lg">Save</button>
                <button type="button" onClick={() => setEditing(false)} className="px-6 py-2 border rounded-lg">Cancel</button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-xs text-gray-500 uppercase mb-1">Equipment</p>
                  <p className="font-medium">{rental.equipment_name}</p>
                  <p className="text-sm text-gray-500">{rental.category}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-xs text-gray-500 uppercase mb-1">Renter</p>
                  <p className="font-medium">{rental.renter_name}</p>
                  <p className="text-sm text-gray-500">{rental.renter_email}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-xs text-gray-500 uppercase mb-1">Period</p>
                  <p className="font-medium">{new Date(rental.start_date).toLocaleDateString()} → {new Date(rental.end_date).toLocaleDateString()}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-xs text-gray-500 uppercase mb-1">Total Cost</p>
                  <p className="font-medium text-xl text-indigo-600">${parseFloat(rental.total_cost).toLocaleString()}</p>
                </div>
              </div>
              {rental.notes && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-xs text-gray-500 uppercase mb-1">Notes</p>
                  <p className="text-gray-700">{rental.notes}</p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-bold mb-4">Status</h2>
          <div className="text-center py-6">
            <span className={`px-4 py-2 rounded-full text-sm font-medium capitalize ${statusColor(rental.status)}`}>{rental.status}</span>
          </div>
          <div className="space-y-3 mt-4">
            <div className="flex items-center gap-2 text-sm text-gray-600"><FiCalendar /> Created: {new Date(rental.created_at).toLocaleDateString()}</div>
            <div className="flex items-center gap-2 text-sm text-gray-600"><FiUser /> Owner: {rental.owner_name}</div>
            <div className="flex items-center gap-2 text-sm text-gray-600"><FiDollarSign /> Rate: ${rental.daily_rate}/day</div>
          </div>
        </div>
      </div>
    </div>
  );
}
