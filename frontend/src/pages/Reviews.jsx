import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { recordRows } from '../recordPayload';
import toast from 'react-hot-toast';
import Modal from '../components/Modal';
import { FiStar, FiPlus, FiSearch } from 'react-icons/fi';

export default function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ equipment_id: '', rating: 5, comment: '' });
  const navigate = useNavigate();

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [revRes, eqRes] = await Promise.all([api.get('/reviews'), api.get('/equipment')]);
      setReviews(recordRows(revRes.data));
      setEquipment(recordRows(eqRes.data));
    } catch { toast.error('Failed to load'); }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/reviews', form);
      toast.success('Review created!');
      setShowModal(false);
      setForm({ equipment_id: '', rating: 5, comment: '' });
      loadData();
    } catch (err) { toast.error('Failed to create review'); }
  };

  const filtered = reviews.filter(r =>
    !search || r.equipment_name?.toLowerCase().includes(search.toLowerCase()) || r.comment?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Reviews</h1>
          <p className="text-gray-500 mt-1">{filtered.length} reviews</p>
        </div>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-500 transition-colors">
          <FiPlus size={18} /> Add Review
        </button>
      </div>

      <div className="relative mb-6">
        <FiSearch className="absolute left-3 top-3 text-gray-400" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search reviews..." className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((r) => (
          <div key={r.id} onClick={() => navigate(`/reviews/${r.id}`)} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 cursor-pointer hover:shadow-lg transition-all">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm truncate">{r.equipment_name}</h3>
              <div className="flex items-center gap-1">
                {[...Array(5)].map((_, i) => (
                  <FiStar key={i} size={14} className={i < r.rating ? 'text-amber-400 fill-amber-400' : 'text-gray-200'} />
                ))}
              </div>
            </div>
            <p className="text-gray-600 text-sm line-clamp-3">{r.comment}</p>
            <div className="mt-4 flex items-center justify-between text-xs text-gray-400">
              <span>By {r.reviewer_name}</span>
              <span>{new Date(r.created_at).toLocaleDateString()}</span>
            </div>
          </div>
        ))}
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Write a Review">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Equipment</label>
            <select value={form.equipment_id} onChange={e => setForm({...form, equipment_id: e.target.value})} className="w-full px-3 py-2 border rounded-lg" required>
              <option value="">Select equipment</option>
              {equipment.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Rating</label>
            <div className="flex gap-2">
              {[1,2,3,4,5].map(n => (
                <button key={n} type="button" onClick={() => setForm({...form, rating: n})} className={`p-2 rounded-lg transition-colors ${form.rating >= n ? 'text-amber-400' : 'text-gray-200'}`}>
                  <FiStar size={24} className={form.rating >= n ? 'fill-amber-400' : ''} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Comment</label>
            <textarea value={form.comment} onChange={e => setForm({...form, comment: e.target.value})} rows={4} className="w-full px-3 py-2 border rounded-lg" required />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="flex-1 px-4 py-2.5 border rounded-xl">Cancel</button>
            <button type="submit" className="flex-1 px-4 py-2.5 bg-indigo-600 text-white rounded-xl">Submit Review</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
