import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import toast from 'react-hot-toast';
import Modal from '../components/Modal';
import { FiArrowLeft, FiEdit, FiTrash2, FiMapPin, FiStar, FiCalendar, FiDollarSign } from 'react-icons/fi';

export default function EquipmentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [eq, setEq] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [rentForm, setRentForm] = useState({ start_date: '', end_date: '', notes: '' });
  const [showRentModal, setShowRentModal] = useState(false);

  useEffect(() => { loadEquipment(); }, [id]);

  const loadEquipment = async () => {
    try {
      const { data } = await api.get(`/equipment/${id}`);
      setEq(data);
      setForm(data);
    } catch { toast.error('Equipment not found'); navigate('/equipment'); }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/equipment/${id}`, form);
      toast.success('Equipment updated!');
      setEditing(false);
      loadEquipment();
    } catch (err) { toast.error('Update failed'); }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this equipment?')) return;
    try {
      await api.delete(`/equipment/${id}`);
      toast.success('Equipment deleted');
      navigate('/equipment');
    } catch { toast.error('Delete failed'); }
  };

  const handleRent = async (e) => {
    e.preventDefault();
    const days = Math.ceil((new Date(rentForm.end_date) - new Date(rentForm.start_date)) / (1000 * 60 * 60 * 24));
    const totalCost = days * parseFloat(eq.daily_rate);
    try {
      await api.post('/rentals', { equipment_id: eq.id, ...rentForm, total_cost: totalCost });
      toast.success('Rental created!');
      setShowRentModal(false);
      loadEquipment();
    } catch (err) { toast.error('Rental failed'); }
  };

  if (!eq) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" /></div>;

  const specs = typeof eq.specifications === 'string' ? JSON.parse(eq.specifications) : (eq.specifications || {});

  return (
    <div>
      <button onClick={() => navigate('/equipment')} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 mb-6 transition-colors">
        <FiArrowLeft /> Back to Equipment
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Info */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <img src={eq.image_url || 'https://placehold.co/800x400/e2e8f0/475569?text=Equipment'} alt={eq.name} className="w-full h-72 object-cover" />
            <div className="p-6">
              {editing ? (
                <form onSubmit={handleUpdate} className="space-y-4">
                  <input value={form.name || ''} onChange={e => setForm({...form, name: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-xl font-bold" />
                  <textarea value={form.description || ''} onChange={e => setForm({...form, description: e.target.value})} rows={4} className="w-full px-3 py-2 border rounded-lg" />
                  <div className="grid grid-cols-3 gap-4">
                    <input type="number" value={form.daily_rate || ''} onChange={e => setForm({...form, daily_rate: e.target.value})} className="w-full px-3 py-2 border rounded-lg" placeholder="Daily rate" />
                    <input value={form.location || ''} onChange={e => setForm({...form, location: e.target.value})} className="w-full px-3 py-2 border rounded-lg" placeholder="Location" />
                    <select value={form.status || ''} onChange={e => setForm({...form, status: e.target.value})} className="w-full px-3 py-2 border rounded-lg">
                      <option value="available">Available</option>
                      <option value="rented">Rented</option>
                      <option value="maintenance">Maintenance</option>
                    </select>
                  </div>
                  <div className="flex gap-3">
                    <button type="submit" className="px-6 py-2 bg-indigo-600 text-white rounded-lg">Save</button>
                    <button type="button" onClick={() => { setEditing(false); setForm(eq); }} className="px-6 py-2 border rounded-lg">Cancel</button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="flex items-start justify-between">
                    <div>
                      <h1 className="text-2xl font-bold">{eq.name}</h1>
                      <p className="text-gray-500 mt-1">{eq.category} • Owned by {eq.owner_name}</p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => setEditing(true)} className="p-2 hover:bg-indigo-50 text-indigo-600 rounded-lg transition-colors"><FiEdit size={18} /></button>
                      <button onClick={handleDelete} className="p-2 hover:bg-red-50 text-red-600 rounded-lg transition-colors"><FiTrash2 size={18} /></button>
                    </div>
                  </div>
                  <p className="text-gray-600 mt-4 leading-relaxed">{eq.description}</p>
                  <div className="flex flex-wrap gap-4 mt-6">
                    <div className="flex items-center gap-2 text-gray-600"><FiMapPin /> {eq.location}</div>
                    <div className="flex items-center gap-2 text-gray-600"><FiStar className="text-amber-400" /> {eq.condition_rating}/10 condition</div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Specifications */}
          {Object.keys(specs).length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mt-6">
              <h2 className="text-lg font-bold mb-4">Specifications</h2>
              <div className="grid grid-cols-2 gap-3">
                {Object.entries(specs).map(([key, val]) => (
                  <div key={key} className="bg-gray-50 rounded-lg p-3">
                    <p className="text-xs text-gray-500 uppercase">{key.replace(/_/g, ' ')}</p>
                    <p className="font-medium">{val}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-bold mb-4">Pricing</h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-indigo-50 rounded-lg">
                <span className="text-gray-600">Daily</span>
                <span className="text-xl font-bold text-indigo-600">${eq.daily_rate}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-gray-600">Weekly</span>
                <span className="text-lg font-bold">${eq.weekly_rate}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-gray-600">Monthly</span>
                <span className="text-lg font-bold">${eq.monthly_rate}</span>
              </div>
            </div>
            {eq.status === 'available' && (
              <button onClick={() => setShowRentModal(true)} className="w-full mt-6 py-3 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-600/20">
                Rent This Equipment
              </button>
            )}
            <div className="mt-4 p-3 bg-gray-50 rounded-lg text-center">
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${eq.status === 'available' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                {eq.status?.toUpperCase()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Rent Modal */}
      <Modal isOpen={showRentModal} onClose={() => setShowRentModal(false)} title="Rent Equipment">
        <form onSubmit={handleRent} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
            <input type="date" value={rentForm.start_date} onChange={e => setRentForm({...rentForm, start_date: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
            <input type="date" value={rentForm.end_date} onChange={e => setRentForm({...rentForm, end_date: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea value={rentForm.notes} onChange={e => setRentForm({...rentForm, notes: e.target.value})} rows={3} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          {rentForm.start_date && rentForm.end_date && (
            <div className="p-4 bg-indigo-50 rounded-lg">
              <p className="text-sm text-gray-600">Estimated Cost</p>
              <p className="text-2xl font-bold text-indigo-600">
                ${(Math.ceil((new Date(rentForm.end_date) - new Date(rentForm.start_date)) / (1000 * 60 * 60 * 24)) * parseFloat(eq.daily_rate)).toLocaleString()}
              </p>
            </div>
          )}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setShowRentModal(false)} className="flex-1 px-4 py-2.5 border rounded-xl">Cancel</button>
            <button type="submit" className="flex-1 px-4 py-2.5 bg-indigo-600 text-white rounded-xl">Confirm Rental</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
