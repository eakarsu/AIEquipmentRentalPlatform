import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import toast from 'react-hot-toast';
import Modal from '../components/Modal';
import { FiPlus, FiSearch, FiFilter, FiMapPin, FiStar } from 'react-icons/fi';

const categories = ['All', 'Construction', 'Landscaping', 'Industrial', 'Events', 'Technology', 'Transportation'];

export default function Equipment() {
  const [equipment, setEquipment] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', category: 'Construction', daily_rate: '', weekly_rate: '', monthly_rate: '', location: '', condition_rating: 8, image_url: '' });
  const navigate = useNavigate();

  useEffect(() => { loadEquipment(); }, []);

  useEffect(() => {
    let result = equipment;
    if (category !== 'All') result = result.filter(e => e.category === category);
    if (search) result = result.filter(e => e.name.toLowerCase().includes(search.toLowerCase()) || e.description?.toLowerCase().includes(search.toLowerCase()));
    setFiltered(result);
  }, [equipment, search, category]);

  const loadEquipment = async () => {
    try {
      const { data } = await api.get('/equipment', { params: { page: 1, limit: 100 } });
      // API returns { data: [], pagination: {} } — fall back to raw array for older builds
      setEquipment(Array.isArray(data) ? data : (data?.data || []));
    } catch (err) { toast.error('Failed to load equipment'); }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/equipment', { ...form, daily_rate: parseFloat(form.daily_rate), weekly_rate: parseFloat(form.weekly_rate || form.daily_rate * 6), monthly_rate: parseFloat(form.monthly_rate || form.daily_rate * 22) });
      toast.success('Equipment created!');
      setShowModal(false);
      setForm({ name: '', description: '', category: 'Construction', daily_rate: '', weekly_rate: '', monthly_rate: '', location: '', condition_rating: 8, image_url: '' });
      loadEquipment();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed to create'); }
  };

  const statusColor = (s) => {
    const c = { available: 'bg-emerald-100 text-emerald-700', rented: 'bg-blue-100 text-blue-700', maintenance: 'bg-amber-100 text-amber-700' };
    return c[s] || 'bg-gray-100 text-gray-700';
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Equipment</h1>
          <p className="text-gray-500 mt-1">{filtered.length} items available</p>
        </div>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-600/20">
          <FiPlus size={18} /> Add Equipment
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 mb-6">
        <div className="relative flex-1 min-w-[200px]">
          <FiSearch className="absolute left-3 top-3 text-gray-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search equipment..." className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white" />
        </div>
        <div className="flex gap-2 flex-wrap">
          {categories.map(c => (
            <button key={c} onClick={() => setCategory(c)} className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${category === c ? 'bg-indigo-600 text-white shadow-lg' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'}`}>
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filtered.map((eq) => (
          <div key={eq.id} onClick={() => navigate(`/equipment/${eq.id}`)} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden cursor-pointer hover:shadow-lg hover:-translate-y-1 transition-all group">
            <div className="relative">
              <img src={eq.image_url || 'https://placehold.co/400x250/e2e8f0/475569?text=Equipment'} alt={eq.name} className="w-full h-48 object-cover group-hover:scale-105 transition-transform" />
              <span className={`absolute top-3 right-3 px-2 py-1 rounded-full text-xs font-medium ${statusColor(eq.status)}`}>{eq.status}</span>
              <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-sm text-white px-2 py-1 rounded-lg text-xs">{eq.category}</div>
            </div>
            <div className="p-4">
              <h3 className="font-semibold text-gray-900 truncate">{eq.name}</h3>
              <p className="text-sm text-gray-500 mt-1 line-clamp-2">{eq.description}</p>
              <div className="flex items-center justify-between mt-3">
                <span className="text-lg font-bold text-indigo-600">${eq.daily_rate}<span className="text-sm text-gray-400 font-normal">/day</span></span>
                <div className="flex items-center gap-1 text-sm text-gray-500">
                  <FiMapPin size={14} /> <span className="truncate max-w-[100px]">{eq.location}</span>
                </div>
              </div>
              <div className="flex items-center gap-1 mt-2">
                {[...Array(5)].map((_, i) => (
                  <FiStar key={i} size={14} className={i < Math.round(eq.condition_rating / 2) ? 'text-amber-400 fill-amber-400' : 'text-gray-200'} />
                ))}
                <span className="text-xs text-gray-500 ml-1">{eq.condition_rating}/10</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Create Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Add New Equipment" size="lg">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-400 focus:outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <select value={form.category} onChange={e => setForm({...form, category: e.target.value})} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-400 focus:outline-none">
                {categories.filter(c => c !== 'All').map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} rows={3} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-400 focus:outline-none" required />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Daily Rate ($)</label>
              <input type="number" value={form.daily_rate} onChange={e => setForm({...form, daily_rate: e.target.value})} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-400 focus:outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Weekly Rate ($)</label>
              <input type="number" value={form.weekly_rate} onChange={e => setForm({...form, weekly_rate: e.target.value})} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-400 focus:outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Monthly Rate ($)</label>
              <input type="number" value={form.monthly_rate} onChange={e => setForm({...form, monthly_rate: e.target.value})} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-400 focus:outline-none" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
              <input value={form.location} onChange={e => setForm({...form, location: e.target.value})} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-400 focus:outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Condition (1-10)</label>
              <input type="number" min="1" max="10" value={form.condition_rating} onChange={e => setForm({...form, condition_rating: parseInt(e.target.value)})} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-400 focus:outline-none" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Image URL</label>
            <input value={form.image_url} onChange={e => setForm({...form, image_url: e.target.value})} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-400 focus:outline-none" placeholder="https://..." />
          </div>
          <div className="flex gap-3 pt-4">
            <button type="button" onClick={() => setShowModal(false)} className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors">Cancel</button>
            <button type="submit" className="flex-1 px-4 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-500 transition-colors">Create Equipment</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
