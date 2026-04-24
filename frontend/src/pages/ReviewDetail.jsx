import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiEdit, FiTrash2, FiStar } from 'react-icons/fi';

export default function ReviewDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [review, setReview] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ rating: 5, comment: '' });

  useEffect(() => { loadReview(); }, [id]);

  const loadReview = async () => {
    try {
      const { data } = await api.get(`/reviews/${id}`);
      setReview(data);
      setForm({ rating: data.rating, comment: data.comment });
    } catch { toast.error('Review not found'); navigate('/reviews'); }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try { await api.put(`/reviews/${id}`, form); toast.success('Review updated!'); setEditing(false); loadReview(); }
    catch { toast.error('Update failed'); }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this review?')) return;
    try { await api.delete(`/reviews/${id}`); toast.success('Deleted'); navigate('/reviews'); }
    catch { toast.error('Delete failed'); }
  };

  if (!review) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" /></div>;

  return (
    <div>
      <button onClick={() => navigate('/reviews')} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 mb-6"><FiArrowLeft /> Back to Reviews</button>

      <div className="max-w-2xl bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold">{review.equipment_name}</h1>
            <p className="text-gray-500">Review by {review.reviewer_name}</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setEditing(!editing)} className="p-2 hover:bg-indigo-50 text-indigo-600 rounded-lg"><FiEdit size={18} /></button>
            <button onClick={handleDelete} className="p-2 hover:bg-red-50 text-red-600 rounded-lg"><FiTrash2 size={18} /></button>
          </div>
        </div>

        {editing ? (
          <form onSubmit={handleUpdate} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Rating</label>
              <div className="flex gap-2">
                {[1,2,3,4,5].map(n => (
                  <button key={n} type="button" onClick={() => setForm({...form, rating: n})} className="p-1">
                    <FiStar size={24} className={form.rating >= n ? 'text-amber-400 fill-amber-400' : 'text-gray-200'} />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Comment</label>
              <textarea value={form.comment} onChange={e => setForm({...form, comment: e.target.value})} rows={4} className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div className="flex gap-3">
              <button type="submit" className="px-6 py-2 bg-indigo-600 text-white rounded-lg">Save</button>
              <button type="button" onClick={() => setEditing(false)} className="px-6 py-2 border rounded-lg">Cancel</button>
            </div>
          </form>
        ) : (
          <>
            <div className="flex items-center gap-1 mb-4">
              {[...Array(5)].map((_, i) => (
                <FiStar key={i} size={20} className={i < review.rating ? 'text-amber-400 fill-amber-400' : 'text-gray-200'} />
              ))}
              <span className="ml-2 text-gray-500">{review.rating}/5</span>
            </div>
            <p className="text-gray-700 leading-relaxed">{review.comment}</p>
            <p className="mt-4 text-sm text-gray-400">Posted on {new Date(review.created_at).toLocaleDateString()}</p>
          </>
        )}
      </div>
    </div>
  );
}
